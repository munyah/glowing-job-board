# Date Sorting & Posted Date Display — Design Spec

**Date:** 2026-08-11
**Status:** Approved

---

## 1. Purpose

Two small additions to the job search UI:

1. Let users sort search results by posting date (newest/oldest first), defaulting to newest-first — matching current behavior.
2. Show the posted date on each job card so users can see how fresh a listing is without opening it.

---

## 2. Scope

- Sorting is by `postedAt` only (no other sort fields — out of scope).
- Sort is applied server-side via Prisma, consistent with existing pagination which is also server-driven.
- No schema/DB changes — `Job.postedAt` already exists and is already returned by the `jobs` query.

---

## 3. GraphQL API changes

`src/lib/graphql/typeDefs.ts`:
- New enum:
  ```graphql
  enum SortOrder {
    ASC
    DESC
  }
  ```
- `Query.jobs` gains `sortOrder: SortOrder` (nullable — omitted means `DESC`).

`src/lib/graphql/resolvers.ts`:
- `jobs` resolver reads `args.sortOrder`, and passes `orderBy: { postedAt: args.sortOrder === 'ASC' ? 'asc' : 'desc' }` to `prisma.job.findMany`. Any value other than `'ASC'` (including `undefined`) yields `'desc'`, preserving current default behavior.

---

## 4. SearchPanel changes

`src/components/SearchPanel.tsx`:
- `SEARCH_JOBS` query gains `$sortOrder: SortOrder` variable, passed through to the `jobs(...)` call.
- New `<select id="sortOrder" name="sortOrder">` control added next to the existing filters:
  - `"DESC"` → label "Newest first" (default/selected)
  - `"ASC"` → label "Oldest first"
- `handleSubmit` reads the select's value via `FormData` and includes it in the vars passed to `runSearch`.
- `currentVarsRef.current`'s initial value gains `sortOrder: 'DESC'`, so the auto-search-on-mount effect and the `onPageChange` re-fetch (which reuses `currentVarsRef.current`) stay consistent with the form default.

No changes to `JobGrid` — pagination already re-runs through `currentVarsRef`, which will now carry `sortOrder`.

---

## 5. JobCard changes

`src/components/JobCard.tsx`:
- New helper `formatRelativeDate(postedAt: string): string`:
  - `"Posted today"` — same calendar day
  - `"Posted yesterday"` — 1 day ago
  - `"Posted N days ago"` — 2–29 days ago
  - `"Posted on D MMM YYYY"` (e.g. "Posted on 11 Aug 2026") — 30+ days ago
  - `"Posted date unknown"` — unparseable input (see §6)
- Rendered as a `<p className="text-xs text-slate-400 dark:text-slate-500">` directly under the existing company-name line (before the tech stack chips), so it reads as part of the card header without competing visually with salary.

---

## 6. Error handling

- `formatRelativeDate` guards against an invalid/unparseable `postedAt`: if `Date` parsing fails (`isNaN`), it returns `"Posted date unknown"` rather than "Posted on Invalid Date".
- No new error states on the server side beyond existing GraphQL error handling (`sortOrder` is optional and enum-validated by GraphQL itself; an invalid value is rejected by the GraphQL layer before reaching the resolver).

---

## 7. Testing

- `src/__tests__/graphql/resolvers.test.ts`: `jobs` resolver sorts `DESC` by default, and respects explicit `sortOrder: 'ASC'` / `'DESC'`.
- `src/components/SearchPanel.test.tsx`: sort `<select>` renders with "Newest first" default-selected; submitting includes `sortOrder` in the query variables fired.
- `src/components/JobCard.test.tsx`: `formatRelativeDate` cases — today, yesterday, N days ago, ≥30 days ago (absolute format), invalid date.

---

## 8. Out of scope

- Sorting by salary, relevance, or commute time.
- Persisting the user's sort choice (e.g. in URL or localStorage).
