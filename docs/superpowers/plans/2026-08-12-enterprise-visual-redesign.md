# Enterprise Visual Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle the existing job board UI (header, search panel, job cards, grid, pagination, theme toggle) from default Tailwind-starter styling to an enterprise/corporate-SaaS look — no new sections, no new content, no data/API changes.

**Architecture:** Pure presentational change across existing components. Swap the `indigo` accent for `blue`, make the header a permanent solid dark bar, tighten radii/shadows, fix the dead `--font-geist-sans` reference, and replace emoji/ASCII-arrow icons with `lucide-react` SVG icons.

**Tech Stack:** Next.js 16 (App Router), React 19, Tailwind CSS v4, Jest + React Testing Library, `lucide-react` (new).

## Global Constraints

- No new sections, content, logomark, or font-family change — wordmark stays text-only, Inter stays the typeface (per `docs/superpowers/specs/2026-08-12-enterprise-visual-redesign-design.md` §2).
- Accent color everywhere `indigo-*` is currently used → `blue-700`/`blue-600` (light), `blue-400` (dark) (spec §3).
- Header: solid `bg-slate-900` with white/`slate-100` text, fixed regardless of light/dark theme (spec §3).
- Radii: `rounded-xl` → `rounded-lg`; `rounded-full` on non-status elements → `rounded-md`. Only the "Sponsorship Confirmed" badge keeps `rounded-full` (spec §3).
- Cards/panels: flat (`border` only) by default, `hover:shadow-md` on interactive cards — no ambient `shadow-sm` on static surfaces (spec §3).
- New dependency: `lucide-react` (spec §2).
- No backend/GraphQL/data-model changes (spec §7).

Tasks 2–6 each touch a different component and only depend on Task 1 (the `lucide-react` install) — they can be done in any order, or in parallel, once Task 1 is complete.

---

### Task 1: Install `lucide-react` and fix font/token wiring

**Files:**
- Modify: `src/app/layout.tsx`
- Modify: `src/app/globals.css`

**Interfaces:**
- Consumes: nothing.
- Produces: `lucide-react` importable by any component (used in Tasks 3–6); `--font-inter` CSS variable set on `<body>`; Tailwind's `font-sans` utility now resolves to Inter instead of the undefined `--font-geist-sans`.

- [ ] **Step 1: Install the dependency**

Run: `npm install lucide-react`

- [ ] **Step 2: Establish a baseline — run the full test suite before making any code changes**

Run: `npm test`
Expected: all existing tests pass (this is the regression baseline for this task — there's no new testable behavior here, only a dependency install and a font-wiring fix, so the "test" for this task is confirming nothing broke).

- [ ] **Step 3: Fix the Inter font wiring in `layout.tsx`**

Replace the whole file with:

```tsx
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { ApolloClientProvider } from "@/providers/ApolloProvider";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "UK Tech Route",
  description: "Find sponsored tech jobs in London & Birmingham with commute cost breakdowns",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-50`}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <ApolloClientProvider>
            {children}
          </ApolloClientProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
```

(Changed: `inter.className` → `${inter.variable} font-sans`, so Inter is exposed as a CSS variable that Tailwind's `font-sans` utility — wired in Step 4 — actually uses, instead of relying on a Next.js-generated class name with no connection to the `--font-sans` token.)

- [ ] **Step 4: Fix `--font-sans` and remove the dead font-family override in `globals.css`**

Replace the whole file with:

```css
@import "tailwindcss";

:root {
  --background: #ffffff;
  --foreground: #171717;
}

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --font-sans: var(--font-inter);
  --font-mono: var(--font-geist-mono);
}

@media (prefers-color-scheme: dark) {
  :root {
    --background: #0a0a0a;
    --foreground: #ededed;
  }
}

body {
  background: var(--background);
  color: var(--foreground);
}
```

(Changed: `--font-sans: var(--font-geist-sans)` → `var(--font-inter)` since Geist was never loaded; removed the hardcoded `font-family: Arial, Helvetica, sans-serif;` from `body` — it was dead weight, silently overridden by the `inter.className` selector's higher specificity, and is no longer needed now that `font-sans` on `<body>` resolves correctly.)

- [ ] **Step 5: Run the full test suite again to confirm nothing broke**

Run: `npm test`
Expected: same pass count as Step 2's baseline.

- [ ] **Step 6: Run the production build to catch any compile-time issues**

Run: `npm run build`
Expected: build succeeds with no errors.

- [ ] **Step 7: Commit**

```bash
git add package.json package-lock.json src/app/layout.tsx src/app/globals.css
git commit -m "chore: add lucide-react, fix dead --font-sans wiring

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"
```

---

### Task 2: Restyle the header

**Files:**
- Modify: `src/app/page.tsx:57-68`

**Interfaces:**
- Consumes: `ThemeToggle` (unchanged import/usage, from Task 3 — order doesn't matter, `ThemeToggle`'s external props/behavior aren't changing).
- Produces: nothing consumed by later tasks.

- [ ] **Step 1: Run the existing test for this file as a baseline**

Run: `npm test -- page.test.tsx`
Expected: all tests pass (baseline — this task doesn't add new testable behavior, it's a pure class-name/markup restyle of static chrome).

- [ ] **Step 2: Restyle the header block**

In `src/app/page.tsx`, replace:

```tsx
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <header className="sticky top-0 z-10 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <h1 className="text-xl font-bold tracking-tight text-indigo-600 dark:text-indigo-400">
            UK Tech Route
          </h1>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 flex flex-col gap-6">
```

with:

```tsx
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <header className="sticky top-0 z-10 border-b border-slate-800 bg-slate-900">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
          <h1 className="text-lg font-bold tracking-tight text-white">
            UK Tech Route
          </h1>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 flex flex-col gap-8">
```

(The header is now a permanent solid `slate-900` bar in both themes, per the Global Constraints — no more `dark:` variants on it since it doesn't change with theme. Main content gap widened from `gap-6` to `gap-8`.)

- [ ] **Step 3: Run the test again to confirm it still passes**

Run: `npm test -- page.test.tsx`
Expected: same pass count as Step 1.

- [ ] **Step 4: Commit**

```bash
git add src/app/page.tsx
git commit -m "style: make header a permanent dark navy bar

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"
```

---

### Task 3: Replace ThemeToggle emoji with lucide icons

**Files:**
- Modify: `src/components/ThemeToggle.tsx`
- Test: `src/components/ThemeToggle.test.tsx` (no changes expected — verify only)

**Interfaces:**
- Consumes: `lucide-react`'s `Sun`, `Moon` exports (from Task 1).
- Produces: `ThemeToggle` component — same export name, same props (none), same `aria-label="Toggle theme"`. No change to its public interface.

- [ ] **Step 1: Run the existing test as a baseline**

Run: `npm test -- ThemeToggle.test.tsx`
Expected: 2 tests pass.

- [ ] **Step 2: Swap emoji for icons**

Replace the whole file with:

```tsx
'use client'

import { Moon, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()

  return (
    <button
      aria-label="Toggle theme"
      onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      className="rounded-md p-2 text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
    >
      {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  )
}
```

(The button's colors are no longer `dark:`-conditional — it now always sits on the permanent dark header from Task 2, so it needs one consistent light-on-dark color scheme rather than adapting to the page theme.)

- [ ] **Step 3: Run the test again to confirm it still passes**

Run: `npm test -- ThemeToggle.test.tsx`
Expected: 2 tests pass (the test queries by `aria-label`/role, not by icon content, so it's unaffected by the emoji→icon swap).

- [ ] **Step 4: Commit**

```bash
git add src/components/ThemeToggle.tsx
git commit -m "style: replace emoji theme toggle with lucide Sun/Moon icons

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"
```

---

### Task 4: Restyle SearchPanel

**Files:**
- Modify: `src/components/SearchPanel.tsx:1-6` (imports), `:148-256` (form JSX)
- Test: `src/components/SearchPanel.test.tsx` (no changes expected — verify only)

**Interfaces:**
- Consumes: `lucide-react`'s `Search` export (from Task 1).
- Produces: `SearchPanel` component — same export name, same props (`onResults`, `onPageChange`), same field `id`/`name`/`htmlFor` values (so parent `page.tsx` and `FormData`-based submit logic are untouched).

- [ ] **Step 1: Run the existing test as a baseline**

Run: `npm test -- SearchPanel.test.tsx`
Expected: all tests pass.

- [ ] **Step 2: Add the `Search` icon import**

In `src/components/SearchPanel.tsx`, replace:

```tsx
'use client'

import { useEffect, useRef, useState } from 'react'
import { gql } from '@apollo/client'
import { useQuery, useLazyQuery } from '@apollo/client/react'
```

with:

```tsx
'use client'

import { useEffect, useRef, useState } from 'react'
import { gql } from '@apollo/client'
import { useQuery, useLazyQuery } from '@apollo/client/react'
import { Search } from 'lucide-react'
```

- [ ] **Step 3: Restyle the form**

Replace the whole `return (...)` block (from `return (` through the closing `)` before the component's final `}`) with:

```tsx
  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-wrap items-end gap-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4"
    >
      <div className="hidden flex-col gap-1">
        <label htmlFor="originTown" className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          Origin Town
        </label>
        <select
          id="originTown"
          name="originTownId"
          className="rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2 py-1 text-sm"
        >
          <option value="">Any</option>
          {towns.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="city" className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          City
        </label>
        <select
          id="city"
          name="city"
          className="h-9 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/40 focus:border-blue-600"
        >
          <option value="">Any</option>
          {CITIES.map((c) => (
            <option key={c} value={c}>
              {c.charAt(0) + c.slice(1).toLowerCase()}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="sortOrder" className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          Sort by Date
        </label>
        <select
          id="sortOrder"
          name="sortOrder"
          defaultValue="DESC"
          className="h-9 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/40 focus:border-blue-600"
        >
          <option value="DESC">Newest first</option>
          <option value="ASC">Oldest first</option>
        </select>
      </div>

      <div className="hidden flex-col gap-1">
        <label htmlFor="maxTravel" className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          Max Travel (min)
        </label>
        <select
          id="maxTravel"
          name="maxTravelMinutes"
          className="rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2 py-1 text-sm"
        >
          <option value="">Any</option>
          {MAX_TRAVEL_OPTIONS.map((m) => (
            <option key={m} value={m}>
              {m} min
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="minSalary" className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          Min Salary (£)
        </label>
        <input
          id="minSalary"
          name="minSalary"
          type="number"
          defaultValue={41700}
          className="h-9 w-32 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/40 focus:border-blue-600"
        />
      </div>

      <div className="flex items-end gap-2">
        <label htmlFor="sponsorOnly" className="text-sm font-medium text-slate-700 dark:text-slate-300">
          Visa Sponsorship Only
        </label>
        <input
          id="sponsorOnly"
          name="sponsorOnly"
          type="checkbox"
          defaultChecked
          className="h-4 w-4 rounded border-slate-300 accent-blue-700"
        />
      </div>

      <div className="flex items-end">
        <button
          type="submit"
          className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800 transition-colors"
        >
          <Search className="h-4 w-4" />
          Search
        </button>
      </div>
    </form>
  )
}
```

(All `id`/`name`/`htmlFor` values and the two `hidden` fields' visibility are unchanged — only visible controls' classes changed: uppercase eyebrow labels, `h-9`/`rounded-md`/blue focus rings on inputs, `indigo` → `blue` on the submit button plus the new `Search` icon, `accent-blue-700` on the checkbox.)

- [ ] **Step 4: Run the test again to confirm it still passes**

Run: `npm test -- SearchPanel.test.tsx`
Expected: same pass count as Step 1 (all queries are role/accessible-name based, unaffected by class or icon changes).

- [ ] **Step 5: Commit**

```bash
git add src/components/SearchPanel.tsx
git commit -m "style: restyle SearchPanel as a bordered toolbar with blue accent

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"
```

---

### Task 5: Restyle JobCard

**Files:**
- Modify: `src/components/JobCard.tsx`
- Test: `src/components/JobCard.test.tsx` (no changes expected — verify only)

**Interfaces:**
- Consumes: `lucide-react`'s `ArrowUpRight`, `ShieldCheck` exports (from Task 1).
- Produces: `JobCard` component — same export, same `Props` shape. `formatRelativeDate(postedAt: string, now: Date = new Date()): string` — same signature and return values, unchanged (still exported for `JobCard.test.tsx` to import directly).

- [ ] **Step 1: Run the existing test as a baseline**

Run: `npm test -- JobCard.test.tsx`
Expected: all tests pass.

- [ ] **Step 2: Restyle the card**

Replace the whole file with:

```tsx
'use client'

import { ArrowUpRight, ShieldCheck } from 'lucide-react'

interface Job {
  id: string
  title: string
  salaryMin: number | null
  salaryMax: number | null
  techStack: string[]
  isHybrid: boolean
  officeDaysPerWeek: number
  jobUrl: string
  postedAt: string
}

interface Company {
  id: string
  name: string
  isLicensedSponsor: boolean
  licenseType: string | null
}

interface CommuteRoute {
  id: string
  durationMinutes: number
  anytimeReturnCost: number
  flexiSeasonCost: number | null
  monthlyPassCost: number | null
}

interface Props {
  job: Job
  company: Company
  commute: CommuteRoute | null
  monthlyCommuteCost: number | null
}

function formatSalary(min: number | null, max: number | null): string | null {
  if (min == null && max == null) return null
  const fmt = (n: number) =>
    '£' + n.toLocaleString('en-GB')
  if (min != null && max != null) return `${fmt(min)} – ${fmt(max)}`
  if (min != null) return `from ${fmt(min)}`
  return `up to ${fmt(max!)}`
}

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

export function JobCard({ job, company, commute, monthlyCommuteCost }: Props) {
  const salary = formatSalary(job.salaryMin, job.salaryMax)

  return (
    <article className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col gap-3 transition-shadow hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {job.title}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">{company.name}</p>
          <p className="text-xs uppercase tracking-wide text-slate-400 dark:text-slate-500">{formatRelativeDate(job.postedAt)}</p>
        </div>
        {company.isLicensedSponsor && (
          <span
            title="This company holds a valid UK Skilled Worker visa sponsor licence"
            className="inline-flex items-center gap-1 rounded-full bg-emerald-100 dark:bg-emerald-900 px-2.5 py-0.5 text-xs font-medium text-emerald-800 dark:text-emerald-200 whitespace-nowrap"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Sponsorship Confirmed
          </span>
        )}
      </div>

      {/* Salary */}
      {salary && (
        <p className="text-base font-semibold text-blue-700 dark:text-blue-400">{salary}</p>
      )}

      {/* Tech stack chips */}
      {job.techStack.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {job.techStack.map((tech) => (
            <span
              key={tech}
              className="rounded-md bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-xs text-slate-700 dark:text-slate-300"
            >
              {tech}
            </span>
          ))}
        </div>
      )}

      {/* Commute block */}
      {commute && monthlyCommuteCost != null && (
        <div className="rounded-md bg-slate-50 dark:bg-slate-800/60 px-4 py-3 text-sm text-slate-700 dark:text-slate-300 flex items-center justify-between">
          <span>{commute.durationMinutes} min commute</span>
          <span className="font-semibold text-blue-700 dark:text-blue-400">
            £{monthlyCommuteCost.toFixed(2)} / mo
          </span>
        </div>
      )}

      {job.jobUrl && (
        <a
          href={job.jobUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-sm font-semibold text-blue-700 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300"
        >
          View Job
          <ArrowUpRight className="h-4 w-4" />
        </a>
      )}

    </article>
  )
}
```

(Changes: `rounded-xl`→`rounded-lg`, `shadow-sm`→flat border with `hover:shadow-md`, all `indigo-*`→`blue-*`, tech chips `rounded-full`→`rounded-md`, sponsorship badge gains a `ShieldCheck` icon, "View Job" gains an `ArrowUpRight` icon, and the leftover `console.debug('job details :: ', job)` line is removed.)

- [ ] **Step 3: Run the test again to confirm it still passes**

Run: `npm test -- JobCard.test.tsx`
Expected: same pass count as Step 1 (all assertions are on text content, unaffected by class/icon changes).

- [ ] **Step 4: Commit**

```bash
git add src/components/JobCard.tsx
git commit -m "style: restyle JobCard with blue accent, flat elevation, icons

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"
```

---

### Task 6: Restyle JobGrid and swap pagination arrows for icons

**Files:**
- Modify: `src/components/JobGrid.tsx`
- Modify: `src/components/JobGrid.test.tsx:57-67`

**Interfaces:**
- Consumes: `lucide-react`'s `ChevronLeft`, `ChevronRight` exports (from Task 1); `JobCard` (from Task 5 — unchanged export).
- Produces: `JobGrid` component — same export, same `Props` shape.

- [ ] **Step 1: Run the existing test as a baseline**

Run: `npm test -- JobGrid.test.tsx`
Expected: 6 tests pass, including the two that currently assert on `← Prev` / `Next →` text.

- [ ] **Step 2: Update the pagination test to expect icon buttons instead of arrow glyphs**

In `src/components/JobGrid.test.tsx`, replace:

```tsx
  it('shows Prev/Next buttons when more than one page', () => {
    const pagination = { total: 50, page: 1, pageSize: 20 }
    render(<JobGrid results={[makeJob('1')]} loading={false} searched={true} pagination={pagination} />)
    expect(screen.getByText(/next/i)).toBeInTheDocument()
    expect(screen.getByText(/prev/i)).toBeInTheDocument()
  })

  it('disables Prev on first page and Next on last page', () => {
    const firstPage = { total: 40, page: 1, pageSize: 20 }
    const { rerender } = render(<JobGrid results={[makeJob('1')]} loading={false} searched={true} pagination={firstPage} />)
    expect(screen.getByText(/← prev/i)).toBeDisabled()
    expect(screen.getByText(/next →/i)).not.toBeDisabled()

    const lastPage = { total: 40, page: 2, pageSize: 20 }
    rerender(<JobGrid results={[makeJob('1')]} loading={false} searched={true} pagination={lastPage} />)
    expect(screen.getByText(/next →/i)).toBeDisabled()
    expect(screen.getByText(/← prev/i)).not.toBeDisabled()
  })
```

with:

```tsx
  it('shows Previous/Next buttons when more than one page', () => {
    const pagination = { total: 50, page: 1, pageSize: 20 }
    render(<JobGrid results={[makeJob('1')]} loading={false} searched={true} pagination={pagination} />)
    expect(screen.getByRole('button', { name: /^next$/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /previous/i })).toBeInTheDocument()
  })

  it('disables Previous on first page and Next on last page', () => {
    const firstPage = { total: 40, page: 1, pageSize: 20 }
    const { rerender } = render(<JobGrid results={[makeJob('1')]} loading={false} searched={true} pagination={firstPage} />)
    expect(screen.getByRole('button', { name: /previous/i })).toBeDisabled()
    expect(screen.getByRole('button', { name: /^next$/i })).not.toBeDisabled()

    const lastPage = { total: 40, page: 2, pageSize: 20 }
    rerender(<JobGrid results={[makeJob('1')]} loading={false} searched={true} pagination={lastPage} />)
    expect(screen.getByRole('button', { name: /^next$/i })).toBeDisabled()
    expect(screen.getByRole('button', { name: /previous/i })).not.toBeDisabled()
  })
```

(Switched from `getByText` on arrow glyphs to `getByRole('button', { name: ... })`, which computes the accessible name from the button's text content and ignores the decorative icon — the more robust pattern, and consistent with how `page.test.tsx` and `SearchPanel.test.tsx` already query buttons in this codebase.)

- [ ] **Step 3: Run the test to verify it now fails against the current (pre-restyle) component**

Run: `npm test -- JobGrid.test.tsx`
Expected: FAIL — the two updated tests fail because the buttons still render literal `← Prev` / `Next →` text, so `getByRole('button', { name: /^next$/i })` doesn't match `"Next →"` and `getByRole('button', { name: /previous/i })` doesn't match `"← Prev"`.

- [ ] **Step 4: Restyle the component**

Replace the whole file with:

```tsx
'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { JobCard } from './JobCard'

interface JobResult {
  job: {
    id: string
    title: string
    salaryMin: number | null
    salaryMax: number | null
    techStack: string[]
    isHybrid: boolean
    officeDaysPerWeek: number
    jobUrl: string
    postedAt: string
  }
  company: {
    id: string
    name: string
    isLicensedSponsor: boolean
    licenseType: string | null
  }
  commute: {
    id: string
    durationMinutes: number
    anytimeReturnCost: number
    flexiSeasonCost: number | null
    monthlyPassCost: number | null
  } | null
  monthlyCommuteCost: number | null
}

interface PaginationInfo { total: number; page: number; pageSize: number }

interface Props {
  results: JobResult[]
  loading: boolean
  searched: boolean
  pagination?: PaginationInfo | null
  onPageChange?: (page: number) => void
}

function SkeletonCard() {
  return (
    <div
      data-testid="skeleton-card"
      className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 animate-pulse flex flex-col gap-3"
    >
      <div className="h-5 w-3/4 rounded bg-slate-200 dark:bg-slate-700" />
      <div className="h-4 w-1/2 rounded bg-slate-200 dark:bg-slate-700" />
      <div className="h-4 w-1/3 rounded bg-slate-200 dark:bg-slate-700" />
      <div className="flex gap-2">
        <div className="h-5 w-16 rounded-full bg-slate-200 dark:bg-slate-700" />
        <div className="h-5 w-16 rounded-full bg-slate-200 dark:bg-slate-700" />
      </div>
    </div>
  )
}

function Pagination({ pagination, onPageChange }: Readonly<{ pagination: PaginationInfo; onPageChange?: (pge: number) => void }>) {
  const { total, page, pageSize } = pagination
  const totalPages = Math.ceil(total / pageSize)
  if (totalPages <= 1) return null

  return (
    <div className="flex items-center justify-center gap-2 pt-4">
      <button
        onClick={() => onPageChange?.(page - 1)}
        disabled={page <= 1}
        className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-300 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
      >
        <ChevronLeft className="h-4 w-4" />
        Previous
      </button>
      <span className="text-sm text-slate-500 dark:text-slate-400">
        Page {page} of {totalPages}
      </span>
      <button
        onClick={() => onPageChange?.(page + 1)}
        disabled={page >= totalPages}
        className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-300 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
      >
        Next
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  )
}

export function JobGrid({ results, loading, searched, pagination, onPageChange }: Readonly<Props>) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    )
  }

  if (searched && results.length === 0) {
    return (
      <div className="py-16 text-center text-slate-500 dark:text-slate-400">
        No jobs found matching your criteria.
      </div>
    )
  }

  if (results.length === 0) return null

  const total = pagination?.total ?? results.length

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-slate-500 dark:text-slate-400">
        {total} {total === 1 ? 'job' : 'jobs'} found
      </p>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {results.map((result) => (
          <JobCard
            key={result.job.id}
            job={result.job}
            company={result.company}
            commute={result.commute}
            monthlyCommuteCost={result.monthlyCommuteCost}
          />
        ))}
      </div>
      {pagination && <Pagination pagination={pagination} onPageChange={onPageChange} />}
    </div>
  )
}
```

(Changes: `SkeletonCard` and grid gaps match the new tokens (`rounded-lg`, flat border, `gap-5`), pagination buttons swap literal arrow text for `ChevronLeft`/`ChevronRight` icons plus "Previous"/"Next" text, `rounded-lg`→`rounded-md` on the pagination buttons.)

- [ ] **Step 5: Run the test again to verify it now passes**

Run: `npm test -- JobGrid.test.tsx`
Expected: PASS — all 6 tests green.

- [ ] **Step 6: Commit**

```bash
git add src/components/JobGrid.tsx src/components/JobGrid.test.tsx
git commit -m "style: restyle JobGrid, swap pagination arrows for lucide icons

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"
```

---

### Task 7: Full verification pass

**Files:** none (verification only).

**Interfaces:**
- Consumes: the complete restyled app from Tasks 1–6.
- Produces: nothing — this is the final gate before considering the work done.

- [ ] **Step 1: Run the full test suite**

Run: `npm test`
Expected: all tests pass (same total count as before this plan started, since no tests were removed — one file gained updated assertions in Task 6).

- [ ] **Step 2: Run lint**

Run: `npm run lint`
Expected: no errors. (If `console.debug` removal in Task 5 or any unused-import issues surface, fix them here.)

- [ ] **Step 3: Run the production build**

Run: `npm run build`
Expected: build succeeds.

- [ ] **Step 4: Manually verify in the browser**

Run: `npm run dev`, open `http://localhost:3005`, and check: header is a solid dark navy bar in both light and dark mode; theme toggle shows a sun/moon icon (no emoji); search panel has a bordered look with a blue "Search" button; job cards are flat with a hover shadow, blue salary/commute figures, and a shield icon on the sponsorship badge; pagination buttons show chevron icons instead of arrow characters. Stop the dev server once confirmed.

- [ ] **Step 5: Commit any fixes found in Steps 2–4**

If Steps 2–4 required any code changes, commit them:

```bash
git add -A
git commit -m "fix: address lint/build/visual issues from redesign verification

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"
```

If no changes were needed, skip this step — there's nothing to commit.

---
