# Enterprise Visual Redesign — Design Spec

**Date:** 2026-08-12
**Status:** Approved

---

## 1. Purpose

The site currently reads as a default Next.js/Tailwind starter (`slate`/`indigo` boilerplate palette, emoji theme toggle, text-arrow pagination, unstyled `--font-geist-sans` reference) rather than a professional job board. This is a pure visual restyle to make it look enterprise-grade: corporate SaaS/fintech direction (think Deel, Rippling, LinkedIn Jobs) — a persistent dark chrome, one confident accent color, flat bordered surfaces, tighter radii, and a disciplined type scale.

---

## 2. Scope

- **In scope:** palette, typography, spacing, radii, shadows, and iconography across the existing sections — header, search panel, job grid, job card, pagination, theme toggle.
- **Out of scope:** new sections (no footer, no stats strip, no hero copy), new content/copy, logomark/icon design (wordmark-only), font family change (Inter stays), any data/behavior/API changes.
- New dependency: `lucide-react`, replacing emoji (theme toggle) and ASCII arrows (pagination) with SVG icons.
- Light and dark mode both kept and redesigned to the new palette; the header is the one exception — it stays solid `slate-900` regardless of theme (see §3).

---

## 3. Design tokens

**Accent color:** `indigo-*` → `blue-700`/`blue-600` (light), `blue-400` (dark), applied everywhere indigo is currently used: salary figure, links, focus rings, primary button, commute cost figure. This is the single biggest lever for moving off the "generic AI-Tailwind" look.

**Header chrome:** solid `bg-slate-900` bar with white/`slate-100` text and `border-b border-slate-800`, **fixed regardless of light/dark theme** (currently it's a translucent white/blurred bar that adapts to theme). A permanent dark top bar is a standard enterprise-dashboard signal.

**Radii:** `rounded-xl` → `rounded-lg`, `rounded-full` buttons/panels → `rounded-md`. Two deliberate exceptions kept as `rounded-full` pills: the "Sponsorship Confirmed" status badge (status badges are conventionally pills) and nothing else — tech-stack chips move to `rounded-md` (tag convention, not status convention).

**Elevation:** cards and panels go flat (`border` only) by default; `hover:shadow-md` transition on interactive cards. No ambient `shadow-sm` on static surfaces.

**Typography:**
- Fix `globals.css`: `--font-sans` currently maps to `--font-geist-sans`, which is never defined anywhere (Geist isn't loaded; Inter is applied via `className` on `<body>` instead), so any use of Tailwind's `font-sans` utility silently falls back to the browser default font stack. Wire `Inter` through `next/font/google`'s `variable` option and point `--font-sans` at it, so the CSS variable is real and consistent with the `className` usage.
- Job titles: `font-semibold tracking-tight` (up from `font-semibold` with no tracking).
- Form field labels and card metadata (posted date): uppercase, `text-xs font-semibold tracking-wide`, replacing plain sentence-case `text-sm font-medium` labels.
- Wordmark: `text-lg font-bold tracking-tight text-white` in the header, wordmark-only (no logomark).

---

## 4. Component changes

### `src/app/globals.css`
- Fix the `--font-sans` → Inter wiring described in §3. No separate accent CSS custom properties — the accent scale is applied directly via Tailwind `blue-*` utility classes at each call site (consistent with how `indigo-*` was already used before this redesign), so a token layer would be dead indirection.
- Add `@custom-variant dark (&:where(.dark, .dark *));` — required for Tailwind v4 to key `dark:` utilities off `next-themes`' `class="dark"` toggle instead of defaulting to `prefers-color-scheme`. (Discovered during implementation: this was a pre-existing gap that predates this redesign — the theme toggle never visibly changed colors before this fix.)

### `src/app/layout.tsx`
- Load `Inter` with `variable: '--font-inter'` applied to `<html>` (Tailwind's preflight resolves the font-family variable at `<html>` scope), `font-sans` utility applied on `<body>` alongside the existing background/text classes.

### `src/app/page.tsx` (header)
- Header becomes a solid `slate-900` bar (not translucent/blurred, not theme-adaptive), taller padding, wordmark styled per §3, `ThemeToggle` recolored to sit on a permanently dark bar.
- Main content spacing loosened slightly (`gap-8` in place of `gap-6`).

### `src/components/SearchPanel.tsx`
- Panel becomes a bordered toolbar card (`rounded-lg border`, no reliance on shadow alone).
- Field labels become uppercase eyebrow labels (§3).
- Inputs/selects get a consistent height (`h-9`), `rounded-md` borders, and a blue focus ring (`focus:ring-2 focus:ring-blue-600/40 focus:border-blue-600`) replacing the default browser outline.
- Submit button: `bg-blue-700 hover:bg-blue-800`, `rounded-md`, gains a `Search` icon (`lucide-react`).

### `src/components/JobCard.tsx`
- Card: `rounded-lg border border-slate-200 dark:border-slate-800`, flat by default, `hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 transition-shadow`.
- Job title/company/posted-date styled per §3.
- Sponsorship badge: keeps `rounded-full` pill, adds a `ShieldCheck` icon before the label.
- Salary and commute-cost figures: `blue-700`/`blue-400` (was `indigo-*`).
- Tech-stack chips: `rounded-md` (was `rounded-full`).
- "View Job" becomes an icon-suffixed action (`ArrowUpRight` from `lucide-react`) instead of a bare underlined link.
- Remove the leftover `console.debug('job details :: ', job)` line (touched incidentally while restyling this component).

### `src/components/JobGrid.tsx`
- `SkeletonCard` tokens updated to match the new card (`rounded-lg`, `border-slate-200 dark:border-slate-800`).
- Pagination buttons: replace literal `← Prev` / `Next →` text with `ChevronLeft`/`ChevronRight` icons (`lucide-react`) plus "Previous"/"Next" text (icons decorative, text remains the accessible name).
- Grid gap increased from `gap-4` to `gap-5`/`gap-6` for more breathing room.

### `src/components/ThemeToggle.tsx`
- Emoji (`☀️`/`🌙`) replaced with `Sun`/`Moon` icons from `lucide-react`. `aria-label="Toggle theme"` unchanged.

### `package.json`
- Add `lucide-react` to `dependencies`.

---

## 5. Error handling

None — this is a visual-only change with no new data flows, network calls, or user input handling.

---

## 6. Testing

- `src/components/JobGrid.test.tsx`: two assertions match the literal glyphs `/← prev/i` and `/next →/i` — update to match the new "Previous"/"Next" text now that arrows are icon-only.
- All other existing tests (`page.test.tsx`, `SearchPanel.test.tsx`, `JobCard.test.tsx`, `ThemeToggle.test.tsx`) query by role, accessible name, or actual data text (e.g. `getByRole('button', { name: /toggle theme/i })`, `getByText('£60,000 – £85,000')`) and are unaffected by the restyle — confirmed by inspection before writing this spec.
- Run the full test suite after implementation; fix any incidental breakage from class-name-based queries not caught above.

---

## 7. Out of scope

- New sections (footer, stats strip, hero copy) — explicitly deferred; not part of this restyle.
- Logomark/icon design — wordmark stays text-only.
- Font family change — Inter is kept.
- Any backend, GraphQL, or data-model changes.
