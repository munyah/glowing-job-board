# UK Tech Route — Job & Commute Smart-Planner

A portfolio-grade full-stack application that helps software engineers find sponsored tech jobs in London and Birmingham, with automatic commute cost breakdowns from affordable commuter towns.

## Features

- **Visa sponsorship filter** — cross-references every company against the UK Home Office licensed sponsor register (downloaded fresh on each sync)
- **Paginated job grid** — browse results 21 at a time with Prev/Next controls
- **Dark / light mode** — system default, toggle in the header
- **Auto-search on load** — opens with sponsored jobs (£41,700+ salary) pre-filtered

> **In progress:** Smart commute breakdown — commuter town origin selection and monthly travel cost calculation are built in the backend (routes seeded, resolver wired) but the origin town UI filter is not yet exposed in the search panel. I need to figure out how to source the data.

## Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS + next-themes |
| GraphQL server | graphql-yoga |
| GraphQL client | Apollo Client v4 |
| ORM | Prisma 7 (PrismaPg adapter) |
| Database | PostgreSQL (Aiven cloud) |
| Deployment | Netlify (`@netlify/plugin-nextjs`) |
| Sync script | `tsx` (local CLI) |

## Getting Started

### Prerequisites

- Node.js 20+
- A PostgreSQL database (Aiven free tier works)
- API keys for [Adzuna](https://developer.adzuna.com) and [Reed](https://www.reed.co.uk/developers/jobseeker)

### Environment variables

Create `.env.local` at the project root:

```env
DATABASE_URL=postgres://...?sslmode=no-verify
ADZUNA_APP_ID=
ADZUNA_API_KEY=
REED_API_KEY=
GOVUK_VISA_SPONSOR_URL=https://assets.publishing.service.gov.uk/...Worker_and_Temporary_Worker.csv
```

The gov.uk URL points to the quarterly licensed sponsor spreadsheet — find the latest link on the [UK Visas & Immigration page](https://www.gov.uk/government/publications/register-of-licensed-sponsors-workers).

### Setup

```bash
npm install

# Run DB migrations
npx prisma migrate deploy

# Seed commuter towns, tech hubs, and routes
npm run seed

# Populate jobs from Adzuna + Reed (fetches last 31 days, sorted newest first)
npm run sync
```

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Production build |
| `npm test` | Run Jest unit + component tests |
| `npm run test:e2e` | Run Playwright E2E tests |
| `npm run test:coverage` | Jest with coverage report |
| `npm run seed` | Seed commuter towns, hubs, and routes |
| `npm run sync` | Fetch jobs from Adzuna + Reed and upsert to DB |

## Architecture

```
Browser (Apollo Client)
    │
    ▼
/api/graphql  (graphql-yoga — read-only, no mutations)
    │
    ▼
Prisma 7 + PrismaPg adapter
    │
    ▼
Aiven PostgreSQL

─────────────────────────────
Local CLI (npm run sync)
  ├── AdzunaProvider   — paginates up to 5 pages, filters to last 31 days
  ├── ReedProvider     — HTTP Basic Auth, up to 100 results per city
  ├── parseVisaSponsorSheet — downloads + parses gov.uk XLSX/CSV in-memory
  └── Prisma upserts   → Aiven DB
```

## Testing

```bash
npm test          # 57 unit + component tests (Jest)
npm run test:e2e  # 4 E2E flows (Playwright, requires dev server)
```

E2E flows: happy path search, visa-only filter, empty state, dark mode toggle.

## Deployment (Netlify)

1. Push to GitHub and connect the repo in Netlify
2. Set the five environment variables in **Site settings → Environment variables**
3. Build command and publish directory are configured in `netlify.toml`
4. Run `npm run sync` locally after each deploy to refresh job listings
