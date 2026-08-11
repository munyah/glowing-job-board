# Date Sorting & Posted Date Display Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let users sort job search results by posted date (newest/oldest, defaulting to newest-first) and show each job's posted date on its card.

**Architecture:** Sorting is server-side: a new `sortOrder: SortOrder` GraphQL arg flows from a new `<select>` in `SearchPanel` through Apollo's query variables into the Prisma `orderBy` clause in the `jobs` resolver. `JobCard` gains a pure `formatRelativeDate` helper that turns the already-fetched `job.postedAt` into human-readable text, rendered under the company name.

**Tech Stack:** Next.js 15 (App Router), TypeScript, GraphQL (graphql-yoga, schema in `src/lib/graphql/typeDefs.ts` / `src/lib/graphql/resolvers.ts`), Prisma, Apollo Client, Jest + Testing Library.

## Global Constraints

- Default sort order (no `sortOrder` provided, or any value other than `'ASC'`) is `DESC` — this must exactly preserve current behavior (`orderBy: { postedAt: 'desc' }`).
- No DB schema changes — `Job.postedAt` already exists in `prisma/schema.prisma:50`.
- Follow existing test conventions exactly: resolver tests use the `mockPrisma` pattern in `src/__tests__/graphql/resolvers.test.ts`; component tests use Testing Library with the existing `jest.mock('@apollo/client/react', ...)` pattern in `src/components/SearchPanel.test.tsx`.
- Run `npm test` (Jest) after every implementation step, not just at the end of a task.

---

### Task 1: GraphQL `sortOrder` arg — schema + resolver

**Files:**
- Modify: `src/lib/graphql/typeDefs.ts`
- Modify: `src/lib/graphql/resolvers.ts`
- Test: `src/__tests__/graphql/resolvers.test.ts`

**Interfaces:**
- Consumes: nothing new — extends the existing `jobs` resolver signature `(_, args, ctx)`.
- Produces: `jobs` resolver now accepts `args.sortOrder?: 'ASC' | 'DESC'`. This is the value `SearchPanel` (Task 2) will send as a GraphQL variable named `sortOrder`.

- [ ] **Step 1: Write the failing resolver tests**

Add to `src/__tests__/graphql/resolvers.test.ts`, inside the existing `describe('jobs resolver', ...)` block (after the `'uses page and pageSize for pagination'` test):

```ts
  it('defaults to descending postedAt order when sortOrder is not provided', async () => {
    mockPrisma.job.findMany.mockResolvedValue([])
    mockPrisma.commuteRoute.findMany.mockResolvedValue([])

    await (resolvers.Query.jobs as Function)(null, {}, ctx)

    expect(mockPrisma.job.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ orderBy: { postedAt: 'desc' } }),
    )
  })

  it('sorts descending when sortOrder is DESC', async () => {
    mockPrisma.job.findMany.mockResolvedValue([])
    mockPrisma.commuteRoute.findMany.mockResolvedValue([])

    await (resolvers.Query.jobs as Function)(null, { sortOrder: 'DESC' }, ctx)

    expect(mockPrisma.job.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ orderBy: { postedAt: 'desc' } }),
    )
  })

  it('sorts ascending when sortOrder is ASC', async () => {
    mockPrisma.job.findMany.mockResolvedValue([])
    mockPrisma.commuteRoute.findMany.mockResolvedValue([])

    await (resolvers.Query.jobs as Function)(null, { sortOrder: 'ASC' }, ctx)

    expect(mockPrisma.job.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ orderBy: { postedAt: 'asc' } }),
    )
  })
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- src/__tests__/graphql/resolvers.test.ts`
Expected: only the new `'sorts ascending when sortOrder is ASC'` test FAILS — actual `orderBy` is currently always `{ postedAt: 'desc' }` regardless of input, so the `DESC` and default-case tests already pass by coincidence (that's fine — they still document current behavior and will keep passing after the change).

- [ ] **Step 3: Add `sortOrder` to the schema**

In `src/lib/graphql/typeDefs.ts`, add the enum right after the `City` enum (after line 5):

```graphql
  enum SortOrder {
    ASC
    DESC
  }
```

Then add `sortOrder: SortOrder` to the `jobs` query args (in the `Query.jobs` block, after `pageSize: Int`):

```graphql
  type Query {
    jobs(
      city: City
      sponsorOnly: Boolean
      minSalary: Int
      maxTravelMinutes: Int
      originTownId: ID
      page: Int
      pageSize: Int
      sortOrder: SortOrder
    ): JobsPage!
```

- [ ] **Step 4: Update the resolver**

In `src/lib/graphql/resolvers.ts`:

Add `sortOrder` to the `args` type (line 12-20):

```ts
      args: {
        city?: City
        sponsorOnly?: boolean
        minSalary?: number
        maxTravelMinutes?: number
        originTownId?: string
        page?: number
        pageSize?: number
        sortOrder?: 'ASC' | 'DESC'
      },
```

Destructure it alongside the other args (line 24):

```ts
      const { city, sponsorOnly, minSalary, maxTravelMinutes, originTownId, sortOrder } = args
```

Replace the hardcoded `orderBy` (line 44):

```ts
          orderBy: { postedAt: sortOrder === 'ASC' ? 'asc' : 'desc' },
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `npm test -- src/__tests__/graphql/resolvers.test.ts`
Expected: PASS (all tests in the file, including the 3 new ones)

- [ ] **Step 6: Commit**

```bash
git add src/lib/graphql/typeDefs.ts src/lib/graphql/resolvers.ts src/__tests__/graphql/resolvers.test.ts
git commit -m "feat: add sortOrder arg to jobs GraphQL query"
```

---

### Task 2: `SearchPanel` sort-order select

**Files:**
- Modify: `src/components/SearchPanel.tsx`
- Test: `src/components/SearchPanel.test.tsx`

**Interfaces:**
- Consumes: `sortOrder?: 'ASC' | 'DESC'` GraphQL arg from Task 1 (used as the `SEARCH_JOBS` query variable name `sortOrder`, values `'ASC' | 'DESC'`).
- Produces: nothing new consumed by later tasks — this is a leaf UI change.

- [ ] **Step 1: Write the failing tests**

Add to `src/components/SearchPanel.test.tsx`, inside the `describe('SearchPanel', ...)` block (after the `'minSalary defaults to 41700'` test):

```ts
  it('renders sort order select defaulted to newest first', () => {
    render(<SearchPanel onResults={onResults} />)
    const select = screen.getByRole('combobox', { name: /sort/i }) as HTMLSelectElement
    expect(select).toBeInTheDocument()
    expect(select.value).toBe('DESC')
  })

  it('submit includes sortOrder in query variables', () => {
    render(<SearchPanel onResults={onResults} />)
    fireEvent.click(screen.getByRole('button', { name: /search/i }))
    expect(mockSearch).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: expect.objectContaining({ sortOrder: 'DESC' }),
      }),
    )
  })

  it('submit sends sortOrder ASC when oldest first is selected', () => {
    render(<SearchPanel onResults={onResults} />)
    fireEvent.change(screen.getByRole('combobox', { name: /sort/i }), { target: { value: 'ASC' } })
    fireEvent.click(screen.getByRole('button', { name: /search/i }))
    expect(mockSearch).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: expect.objectContaining({ sortOrder: 'ASC' }),
      }),
    )
  })
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- src/components/SearchPanel.test.tsx`
Expected: all 3 new tests FAIL — no `sortOrder` select exists yet, and `sortOrder` is never included in query variables.

- [ ] **Step 3: Add `$sortOrder` to the `SEARCH_JOBS` query**

In `src/components/SearchPanel.tsx`, add the variable declaration and pass-through (lines 17-33):

```ts
const SEARCH_JOBS = gql`
  query SearchJobs(
    $city: City
    $sponsorOnly: Boolean
    $minSalary: Int
    $maxTravelMinutes: Int
    $originTownId: ID
    $page: Int
    $pageSize: Int
    $sortOrder: SortOrder
  ) {
    jobs(
      city: $city
      sponsorOnly: $sponsorOnly
      minSalary: $minSalary
      maxTravelMinutes: $maxTravelMinutes
      originTownId: $originTownId
      page: $page
      pageSize: $pageSize
      sortOrder: $sortOrder
    ) {
```

- [ ] **Step 4: Add the sort-order select to the form**

In `src/components/SearchPanel.tsx`, add this block right after the City select's closing `</div>` (after line 183, before the hidden Max Travel block):

```tsx
      <div className="flex flex-col gap-1">
        <label htmlFor="sortOrder" className="text-sm font-medium text-slate-700 dark:text-slate-300">
          Sort by Date
        </label>
        <select
          id="sortOrder"
          name="sortOrder"
          defaultValue="DESC"
          className="rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2 py-1 text-sm"
        >
          <option value="DESC">Newest first</option>
          <option value="ASC">Oldest first</option>
        </select>
      </div>
```

- [ ] **Step 5: Read the select in `handleSubmit` and pass it through**

In `src/components/SearchPanel.tsx`, `handleSubmit` (lines 98-116), read the new field and add it to the `runSearch` vars:

```ts
    const sortOrder = fd.get('sortOrder') as string | null

    runSearch({
      originTownId: originTownId || undefined,
      city: city || undefined,
      maxTravelMinutes: maxTravelMinutes ? Number.parseInt(maxTravelMinutes, 10) : undefined,
      minSalary: minSalary ? Number.parseInt(minSalary, 10) : undefined,
      sponsorOnly,
      sortOrder: sortOrder || 'DESC',
    }, 1) // always reset to page 1 on new search
```

- [ ] **Step 6: Default `currentVarsRef` to include `sortOrder`**

In `src/components/SearchPanel.tsx`, update the initial ref value (line 87) so the auto-search-on-mount effect and pagination re-fetches carry the same default:

```ts
  const currentVarsRef = useRef<Record<string, unknown>>({ sponsorOnly: true, minSalary: 41700, sortOrder: 'DESC' })
```

- [ ] **Step 7: Run tests to verify they pass**

Run: `npm test -- src/components/SearchPanel.test.tsx`
Expected: PASS (all tests in the file)

- [ ] **Step 8: Commit**

```bash
git add src/components/SearchPanel.tsx src/components/SearchPanel.test.tsx
git commit -m "feat: add sort-by-date select to SearchPanel"
```

---

### Task 3: `JobCard` posted-date display

**Files:**
- Modify: `src/components/JobCard.tsx`
- Test: `src/components/JobCard.test.tsx`

**Interfaces:**
- Consumes: `job.postedAt: string` (already present on the `Job` interface in `JobCard.tsx:12`, already returned by the GraphQL `jobs` query — no upstream change needed).
- Produces: exported helper `formatRelativeDate(postedAt: string, now?: Date): string` (the optional `now` param exists solely so tests can pin "today" without mocking global `Date`).

- [ ] **Step 1: Write the failing tests**

Add to `src/components/JobCard.test.tsx`, add the import and a new `describe` block:

```ts
import { render, screen } from '@testing-library/react'
import { JobCard, formatRelativeDate } from './JobCard'
```

(replace the existing `import { JobCard } from './JobCard'` line with the above)

```ts
describe('formatRelativeDate', () => {
  const now = new Date('2026-08-11T12:00:00Z')

  it('returns "Posted today" for the same calendar day', () => {
    expect(formatRelativeDate('2026-08-11T09:00:00Z', now)).toBe('Posted today')
  })

  it('returns "Posted yesterday" for 1 day ago', () => {
    expect(formatRelativeDate('2026-08-10T09:00:00Z', now)).toBe('Posted yesterday')
  })

  it('returns "Posted N days ago" for 2-29 days ago', () => {
    expect(formatRelativeDate('2026-08-01T09:00:00Z', now)).toBe('Posted 10 days ago')
  })

  it('returns an absolute date for 30+ days ago', () => {
    expect(formatRelativeDate('2026-06-01T09:00:00Z', now)).toBe('Posted on 1 Jun 2026')
  })

  it('returns "Posted date unknown" for an unparseable date', () => {
    expect(formatRelativeDate('not-a-date', now)).toBe('Posted date unknown')
  })
})
```

Add to the `describe('JobCard', ...)` block:

```ts
  it('shows the posted date', () => {
    render(
      <JobCard
        job={{ ...baseJob, postedAt: '2026-08-01T09:00:00Z' }}
        company={baseCompany}
        commute={null}
        monthlyCommuteCost={null}
      />,
    )
    expect(screen.getByText(/posted/i)).toBeInTheDocument()
  })
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- src/components/JobCard.test.tsx`
Expected: FAIL — `formatRelativeDate` is not exported / not defined, and no "Posted" text is rendered.

- [ ] **Step 3: Implement `formatRelativeDate` and render it**

In `src/components/JobCard.tsx`, add the helper after `formatSalary` (after line 44):

```ts
export function formatRelativeDate(postedAt: string, now: Date = new Date()): string {
  const posted = new Date(postedAt)
  if (Number.isNaN(posted.getTime())) return 'Posted date unknown'

  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const dayDiff = Math.round(
    (startOfDay(now).getTime() - startOfDay(posted).getTime()) / (1000 * 60 * 60 * 24),
  )

  if (dayDiff <= 0) return 'Posted today'
  if (dayDiff === 1) return 'Posted yesterday'
  if (dayDiff < 30) return `Posted ${dayDiff} days ago`

  const formatted = posted.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
  return `Posted on ${formatted}`
}
```

Then render it under the company name. In the header block (lines 54-69), add a `<p>` right after the company name line:

```tsx
          <p className="text-sm text-slate-500 dark:text-slate-400">{company.name}</p>
          <p className="text-xs text-slate-400 dark:text-slate-500">{formatRelativeDate(job.postedAt)}</p>
```

(the first line already exists at `JobCard.tsx:59` — add the second line directly after it)

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- src/components/JobCard.test.tsx`
Expected: PASS (all tests in the file)

- [ ] **Step 5: Commit**

```bash
git add src/components/JobCard.tsx src/components/JobCard.test.tsx
git commit -m "feat: show posted date on JobCard"
```

---

### Task 4: Full verification

**Files:** none (verification only)

- [ ] **Step 1: Run the full test suite**

Run: `npm test`
Expected: PASS, 0 failures

- [ ] **Step 2: Run lint**

Run: `npm run lint`
Expected: no errors

- [ ] **Step 3: Run typecheck (via build, since no standalone typecheck script exists)**

Run: `npx tsc --noEmit`
Expected: no errors

- [ ] **Step 4: Manual smoke check**

Run: `npm run dev`, open the app, confirm:
- The "Sort by Date" select appears in the search panel, defaulted to "Newest first"
- Switching to "Oldest first" and searching re-orders results
- Each job card shows a "Posted ..." line under the company name
