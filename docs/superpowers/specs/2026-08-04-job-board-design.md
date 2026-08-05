# UK Tech Route: Job & Commute Smart-Planner — Design Spec

**Date:** 2026-08-04  
**Status:** Approved

---

## 1. Purpose

A portfolio Next.js 15 application helping software engineers find tech jobs in London or Birmingham, automatically calculating real-time commute costs from affordable commuter towns. Cross-references company names against the UK Government Visa Sponsor registry to surface jobs offering visa sponsorship.

---

## 2. Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15+ (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS + next-themes |
| GraphQL server | graphql-yoga (App Router route handler) |
| GraphQL client | Apollo Client (browser) |
| ORM | Prisma |
| Database | PostgreSQL (Aiven cloud, already provisioned) |
| Deployment | Netlify (@netlify/plugin-nextjs) |
| Sync script | tsx (local CLI, not a Netlify function) |

---

## 3. Architecture

```
┌─────────────────────────────────────────────────────┐
│                   Netlify (Next.js 15)               │
│                                                     │
│  ┌──────────────┐     ┌──────────────────────────┐  │
│  │  React UI    │────▶│  /api/graphql (route.ts) │  │
│  │ Apollo Client│◀────│  graphql-yoga + resolvers │  │
│  └──────────────┘     └────────────┬─────────────┘  │
│                                    │ Prisma Client   │
└────────────────────────────────────┼────────────────┘
                                     │
                         ┌───────────▼──────────┐
                         │  Aiven PostgreSQL DB  │
                         └───────────────────────┘

  CLI (local only)
  ┌─────────────────────────────────────────────┐
  │  src/scripts/syncJobs.ts                    │
  │  ├── AdzunaProvider  (real API)             │
  │  ├── ReedProvider    (real API)             │
  │  ├── UKVisaRegistry  (gov.uk XLSX download) │
  │  └── Prisma upserts → Aiven DB             │
  └─────────────────────────────────────────────┘
```

**Key decisions:**
- Apollo Client in the browser queries `/api/graphql` for all reads — no Prisma on the client
- The sync script runs locally via `npx tsx src/scripts/syncJobs.ts` — not a Netlify function, as it can run for several minutes
- The gov.uk visa sponsor XLSX is fetched fresh on every sync run and parsed in-memory
- The GraphQL API is read-only — all writes go through the sync script directly via Prisma

---

## 4. Environment Variables

```env
DATABASE_URL=
ADZUNA_APP_ID=
ADZUNA_API_KEY=
REED_API_KEY=
GOVUK_VISA_SPONSOR_URL=
```

---

## 5. Database Schema

Exactly as specified in the brief. Prisma models:

- **TechHub** — named office area (e.g. "Canary Wharf"), belongs to a `City` enum (LONDON | BIRMINGHAM)
- **Company** — unique by name, has `isLicensedSponsor` boolean set by sync script
- **Job** — belongs to Company, stores salary range, tech stack array, hybrid/office days
- **CommuterTown** — origin town with closest station
- **CommuteRoute** — links CommuterTown → TechHub with duration and ticket cost tiers

### Seed Data

**Commuter Towns:**

| Town | Closest Station |
|---|---|
| Stourbridge | Stourbridge Junction |
| Reading | Reading |
| Milton Keynes | Milton Keynes Central |
| Coventry | Coventry |
| Northampton | Northampton |
| Luton | Luton |
| Watford | Watford Junction |
| Slough | Slough |

**Tech Hubs:**
- London: Central London (City/EC2), Canary Wharf, White City
- Birmingham: Birmingham City Centre (Snowhill/Moor Street)

**Sample Commute Routes (anytime return):**

| From | To Hub | ~mins | Anytime Return |
|---|---|---|---|
| Stourbridge | Birmingham City Centre | 35 | £12.40 |
| Coventry | Birmingham City Centre | 25 | £18.20 |
| Reading | Central London | 55 | £52.00 |
| Milton Keynes | Central London | 65 | £62.50 |
| Northampton | Central London | 75 | £69.80 |
| Luton | Central London | 45 | £38.00 |
| Watford | Central London | 25 | £24.60 |
| Slough | Central London | 30 | £28.80 |

Monthly pass and flexi-season costs included where publicly available.

---

## 6. GraphQL API

**Route:** `src/app/api/graphql/route.ts` (graphql-yoga)

### Schema

```graphql
enum City { LONDON BIRMINGHAM }

type Query {
  jobs(
    city: City
    sponsorOnly: Boolean
    minSalary: Int
    maxTravelMinutes: Int
    originTownId: ID
  ): [JobResult!]!
  commuterTowns: [CommuterTown!]!
  techHubs(city: City): [TechHub!]!
}

type JobResult {
  job: Job!
  company: Company!
  commute: CommuteRoute
  monthlyCommuteCost: Float   # anytimeReturnCost × officeDaysPerWeek × 4
}
```

### Resolver Strategy

- Single `jobs` resolver with Prisma `where` clauses for city/sponsorOnly/minSalary
- Prisma `include` fetches company + techHub in one query (no N+1)
- Commute route fetched in a single second query for the selected `originTownId`, keyed by `destinationHubId`
- `monthlyCommuteCost` computed in resolver: `anytimeReturnCost × officeDaysPerWeek × 4`
- No mutations — API is read-only

---

## 7. Frontend UI

**Single page:** `src/app/page.tsx`

### Layout

```
┌──────────────────────────────────────────────────────┐
│  Header: "UK Tech Route" logo + dark/light toggle    │
├──────────────────────────────────────────────────────┤
│  Search Panel (sticky top bar)                       │
│  [Origin Town ▼] [City ▼] [Max Travel ▼]            │
│  [■ Visa Sponsorship Only]   [Search]                │
├──────────────────────────────────────────────────────┤
│  Results count + sort label                          │
│                                                      │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐   │
│  │ Job Card    │ │ Job Card    │ │ Job Card    │   │
│  │ Title       │ │             │ │             │   │
│  │ Company     │ │             │ │             │   │
│  │ £min–£max   │ │             │ │             │   │
│  │ [Sponsored] │ │             │ │             │   │
│  │ ──────────  │ │             │ │             │   │
│  │ Commute     │ │             │ │             │   │
│  │ £75/mo      │ │             │ │             │   │
│  │ 55min · 2d  │ │             │ │             │   │
│  └─────────────┘ └─────────────┘ └─────────────┘   │
└──────────────────────────────────────────────────────┘
```

### Components

- **`SearchPanel`** — controlled form firing Apollo query on submit. Dropdowns: origin town, city, max travel time. Toggle: visa sponsorship only. Min salary pre-set to £41,700 (Skilled Worker visa threshold) with override.
- **`JobGrid`** — responsive CSS grid (1 → 2 → 3 cols). Renders `JobCard` per result with Apollo loading skeletons.
- **`JobCard`** — title, company, salary range, tech stack chips. "Sponsorship Confirmed" badge with tooltip. Smart Commute block: monthly cost, journey time, office days/week.
- **`ThemeProvider`** — next-themes, system default respected.

### Design Tokens

- Base: Slate neutrals
- Accent: `violet-600` / `violet-400`
- Sponsorship badge: green
- Tailwind `dark:` variants throughout

---

## 8. Sync Pipeline

**Entry point:** `src/scripts/syncJobs.ts`  
**Run:** `npx tsx src/scripts/syncJobs.ts`

### Strategy Pattern

```typescript
interface JobBoardProvider {
  fetchJobs(city: string): Promise<NormalizedJob[]>
}

interface NormalizedJob {
  title: string
  companyName: string
  salaryMin: number | null
  salaryMax: number | null
  jobUrl: string
  techStack: string[]
  isHybrid: boolean
  officeDaysPerWeek: number
}
```

### Providers

- **`AdzunaProvider`** — `api.adzuna.com/v1/api/jobs/gb/search`, category=it-jobs, filtered by location. Paginates up to 5 pages per city.
- **`ReedProvider`** — `reed.co.uk/api/1.0/search`, HTTP Basic Auth (API key as username, empty password). Filtered by keywords + locationName.

### Orchestrator Flow

1. Download and parse gov.uk visa sponsor XLSX into a `Set<string>` of normalised company names
2. For each provider × city combination, fetch jobs inside isolated `try/catch` — one failure does not halt others
3. For each job: `upsert` company (set `isLicensedSponsor` by checking the Set), then `upsert` job by URL
4. Log success/failure counts per provider/city

### XLSX Parsing

Uses the `xlsx` (SheetJS) npm package to parse the gov.uk sponsor register spreadsheet in-memory — no file written to disk.

### Tech Stack Parsing

Keyword scan of job description text against a curated list:
`["React", "TypeScript", "Node.js", "Python", "AWS", "Docker", "Kubernetes", "Go", "Java", "PostgreSQL", "GraphQL", "Next.js", "Vue", "Angular", "Redis", "Terraform"]`

---

## 9. File Structure

```
src/
├── app/
│   ├── api/graphql/route.ts        # graphql-yoga handler
│   ├── layout.tsx                  # ThemeProvider, ApolloProvider
│   ├── page.tsx                    # SearchPanel + JobGrid
│   └── globals.css
├── components/
│   ├── SearchPanel.tsx
│   ├── JobGrid.tsx
│   ├── JobCard.tsx
│   └── ThemeToggle.tsx
├── lib/
│   ├── apollo-client.ts            # Apollo Client singleton
│   ├── prisma.ts                   # Prisma Client singleton
│   └── graphql/
│       ├── schema.ts               # type definitions
│       └── resolvers.ts
├── providers/
│   └── ApolloProvider.tsx          # 'use client' wrapper — required by App Router
└── scripts/
    ├── syncJobs.ts                 # orchestrator
    ├── providers/
    │   ├── AdzunaProvider.ts
    │   └── ReedProvider.ts
    └── seed.ts                     # commuter towns + routes seed
prisma/
└── schema.prisma
```

---

## 10. Testing (TDD)

**Framework:** Jest + React Testing Library (via `next/jest` config) for unit and component tests. Playwright for E2E.

**Approach:** Tests are written before implementation for all logic units. Each feature starts with a failing test, then the minimal implementation to make it pass.

### Unit Tests (Jest)

| Unit | What to test |
|---|---|
| `monthlyCommuteCost` | Correct calculation: `anytimeReturnCost × officeDaysPerWeek × 4` |
| `normalizeCompanyName` | Lowercase, strip Ltd/PLC/Inc suffixes for fuzzy sponsor matching |
| `AdzunaProvider.fetchJobs` | Response normalisation with mocked `fetch` |
| `ReedProvider.fetchJobs` | Response normalisation with mocked `fetch`, Basic Auth header set correctly |
| `parseVisaSponsorSheet` | Returns correct `Set<string>` from a fixture XLSX buffer |
| GraphQL `jobs` resolver | Filters by city, sponsorOnly, minSalary with mocked Prisma client |
| GraphQL `commuterTowns` resolver | Returns all towns with mocked Prisma client |

### Component Tests (React Testing Library)

| Component | What to test |
|---|---|
| `SearchPanel` | Renders all controls; submit fires Apollo query with correct variables |
| `JobCard` | Displays salary range, sponsorship badge when `isLicensedSponsor=true`, hides badge when false |
| `JobCard` | Commute block shows correct monthly cost and travel time |
| `JobGrid` | Renders skeleton placeholders while Apollo loading; renders cards on data |
| `ThemeToggle` | Toggles dark/light class on click |

### E2E Tests (Playwright)

| Flow | What to verify |
|---|---|
| Happy path | Select town + city → submit → job cards appear with commute block |
| Visa filter | Toggle sponsorship only → only sponsored jobs visible |
| Empty state | Filter combination with no results → empty state message shown |
| Dark mode | Toggle theme → page background switches |

### Test File Structure

```
src/
├── __tests__/
│   ├── lib/
│   │   ├── monthlyCommuteCost.test.ts
│   │   └── normalizeCompanyName.test.ts
│   ├── graphql/
│   │   └── resolvers.test.ts
│   └── scripts/
│       ├── AdzunaProvider.test.ts
│       ├── ReedProvider.test.ts
│       └── parseVisaSponsorSheet.test.ts
├── components/
│   ├── SearchPanel.test.tsx
│   ├── JobCard.test.tsx
│   └── JobGrid.test.tsx
└── e2e/
    └── jobSearch.spec.ts           # Playwright
```

---

## 11. Out of Scope (v1)

- Authentication / user accounts
- Job saving / bookmarks
- Email alerts
- Real-time commute data (National Rail API)
- Automated scheduled sync (Netlify scheduled functions)
- Pagination UI (initial load returns up to 50 results)
