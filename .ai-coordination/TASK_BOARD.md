# TASK BOARD

Lifecycle: TODO → ASSIGNED → IN_PROGRESS → REVIEW → DONE

| ID | Agent | Title | Depends | Status |
|---|---|---|---|---|
| T0 | Claude | Audit, plan, baseline screenshots, coordination docs | — | DONE |
| T1 | Antigravity | Design system, page specs, SVG assets | T0 | DONE |
| T1R | Claude | Review/approve T1 | T1 | DONE |
| T2 | Codex | Foundation: tokens, primitives, focus/motion, AppShell, auth pages | T1R | DONE |
| T3 | Codex (A) | Problem bank, profile, exam placeholder, admin users | T2 | DONE |
| T4 | Codex (B) | Workspace, editor chrome, console, grading view; split monolith | T2 | DONE |
| T5 | Antigravity | Visual QA sweep (after screenshots) → QA_REPORT findings | T3, T4 | DONE |
| T6 | Codex | Fix QA findings | T5 | ASSIGNED |
| T7 | Claude | Integration, flow tests, acceptance, changelog | T6 | TODO |

---

## T1 — Design system, page specs, visual assets
- **Agent:** Antigravity · **Status:** DONE
- **Objective:** Turn the "engineering notebook" direction (MASTER_PLAN §2) into an implementable design system, per-page specs, and production SVG assets.
- **Context:** `docs/SPEC.md` §3–5, §12–13 (product spec, Vietnamese); `packages/ui/src/tokens.css` (current tokens); `apps/web/src/**` (current UI); `.ai-coordination/screenshots/before/*.png` (baseline); MASTER_PLAN §1 audit.
- **Allowed files:** `.ai-coordination/DESIGN_SYSTEM.md`, `.ai-coordination/specs/**`, `apps/web/src/assets/**`.
- **Dependencies:** none.
- **Deliverables:**
  1. `DESIGN_SYSTEM.md`: colour tokens (light/dark, with contrast ratios for text pairs), typography scale, spacing, radii, borders, 2 shadow levels, z-index, breakpoints, motion tokens (durations/easings + reduced-motion rules), component specs with all states (default/hover/active/focus-visible/disabled/loading/error/success) for: Button, IconButton, Input, Select, Chip/FilterChip, DifficultyBadge, StatusIcon, Tabs, Card, Table, ProgressRing, ProgressBar, Skeleton, EmptyState, Toast, Dialog, Tooltip, Kbd, Avatar menu, TopNav, MobileTabBar.
  2. `specs/<page>.md` for: nav-shell, login (+first-login), problem-bank, workspace, profile, exam-placeholder, admin-users, states (loading/empty/error/success). Each: layout grid per breakpoint (≥1280, 1024–1279, 768–1023, <768), ASCII wireframe, component mapping, copy (Vietnamese, unchanged unless improving clarity), asset usage.
  3. SVG assets in `apps/web/src/assets/`: `brand/logo-mark.svg`, `brand/logo-wordmark.svg`; `illustrations/` — surface-wireframe, sine-waveform, matrix-brackets, contour-map, empty-search, empty-submissions, exam-clock, login-hero. Line-art, `currentColor` or CSS-variable strokes so they theme; each ≤ 8 KB, `viewBox` set, no embedded raster, no text in SVG (Vietnamese text stays in HTML), `role`/title handled by the consumer.
- **Acceptance criteria:** every token has light+dark values; all body/secondary text pairs ≥ 4.5:1 listed; no new fonts beyond Be Vietnam Pro + JetBrains Mono; no glassmorphism/heavy gradients; each spec references only existing routes/features; SVGs valid (open in browser) and theme via currentColor/vars.
- **Validation:** `for f in apps/web/src/assets/**/*.svg; do xmllint --noout "$f"; done` (or open each in Chromium); `wc -c` each SVG ≤ 8192.

## T2–T7
Full task cards are written by Claude after T1R (design approval) — see AGENT_HANDOFF.md.

## T2 — Foundation: tokens, primitives, focus & motion, shell, auth pages
- **Agent:** Codex · **Status:** ASSIGNED
- **Objective:** Implement DESIGN_SYSTEM.md as the single source of styling truth and rebuild the app shell + auth pages on it, without breaking pages owned by T3/T4.
- **Context:** `.ai-coordination/DESIGN_SYSTEM.md`, `specs/nav-shell.md`, `specs/login.md`, `specs/states.md`, AGENT_HANDOFF T1R decisions, `apps/web/src/assets/**`.
- **Allowed files:** see FILE_OWNERSHIP rows for T2 (`packages/ui/src/**`, `apps/web/src/styles/**`, new `apps/web/src/ui/**`, shell components, `App.tsx`, `main.tsx`, `index.html`, `LoginPage`, `FirstLoginPage`).
- **Dependencies:** T1R approved.
- **Deliverables:**
  1. `packages/ui/src/tokens.css` replaced by the DESIGN_SYSTEM token block (light/dark + system preference); keep `THEME_STORAGE_KEY` and theme helpers API in `packages/ui/src/index.ts` unchanged.
  2. `apps/web/src/ui/` primitives (typed React, Radix where applicable, CSS Modules or token-based CSS): Button, IconButton (requires `aria-label`), Input, Select (Radix DropdownMenu RadioGroup, keyboard accessible), Chip/FilterChip, DifficultyBadge, StatusIcon, Badge, Tabs, Card, DataTable styles, ProgressRing, ProgressBar (animated fill), Skeleton, EmptyState (with Illustration), Toast styling, Dialog, Tooltip, Kbd, AvatarMenu, Illustration + BrandMark (`?raw` inline), and an `index.ts` barrel.
  3. Global: `:focus-visible` ring on every interactive element; motion tokens; `@media (prefers-reduced-motion: reduce)` disables transitions/animations except essential; route-change fade (≤200 ms, reduced-motion aware).
  4. Split `styles/global.css` into `styles/{reset,base,layout,legacy}.css` (+ index). `legacy.css` keeps classes still used by T3/T4 pages so they render unchanged until migrated. Remove dead CSS only if provably unused.
  5. AppShell per `specs/nav-shell.md`: TopNav (BrandMark, nav, search trigger → Command palette Ctrl/⌘K over existing `api.listProblems({ q })`, streak/XP chips, AvatarMenu with theme submenu + logout), MobileTabBar (dynamic tabs per T1R), footer.
  6. LoginPage + FirstLoginPage per `specs/login.md` (login-hero illustration on ≥1024 px). Same API calls and redirects as today.
- **Acceptance criteria:** MASTER_PLAN §5 items 1, 4, 5, 7, 8 for touched files; zero inline `style={{}}` in touched files except runtime values; existing pages (problems, workspace, profile, exam, admin) still render and function; no new dependencies.
- **Validation:** `pnpm --filter @mlab/web typecheck && pnpm --filter @mlab/web build`; Claude runs `tools/ui-snap/snap.py` + flow script afterwards.

## T3 — Problem bank, profile, exam placeholder, admin users
- **Agent:** Codex (session A) · **Status:** TODO
- **Objective:** Rebuild the four content pages on T2 primitives per their specs.
- **Context:** `specs/problem-bank.md`, `specs/profile.md`, `specs/exam-placeholder.md`, `specs/admin-users.md`, `specs/states.md`, DESIGN_SYSTEM.md, T2 handoff (primitive APIs).
- **Allowed files:** `apps/web/src/pages/{ProblemsPage,ProfilePage,ExamPlaceholderPage,AdminUsersPage}.tsx`, new `apps/web/src/pages/{problems,profile,exam,admin}/**` (sub-components + `*.module.css`). Read-only: `ui/**`, `styles/**` (report missing primitives instead).
- **Dependencies:** T2 DONE.
- **Deliverables:** replace native `<select>` with `Select`; Problem bank: chip strip, toolbar, DataTable with hover excerpt tooltip, mobile cards, sticky progress rail with animated ProgressRing/Bars, skeleton + empty states with illustrations, "Xóa lọc"; Profile per spec (monogram, metric strip, animated level bar, danger-ghost logout); Exam placeholder per spec (exam-clock illustration, 4×2.5 structure card); Admin users split into sub-components (table, mobile cards, dialogs, CSV import, audit log) — same API calls.
- **Acceptance:** MASTER_PLAN §5; `flows.py` all PASS; no inline styles except runtime values; same query params/URL sync and API usage as before.
- **Validation:** `pnpm --filter @mlab/web typecheck && pnpm --filter @mlab/web build`.

## T4 — Workspace, editor chrome, console, grading view
- **Agent:** Codex (session B) · **Status:** TODO
- **Objective:** Rebuild `/problems/:slug` on T2 primitives per `specs/workspace.md`; split the 1.5k-line monolith.
- **Allowed files:** `apps/web/src/pages/ProblemWorkspacePage.tsx`, `apps/web/src/components/workspace/**`, new `apps/web/src/features/workspace/**`. Read-only: `ui/**`, `styles/**`, `lib/**`, `workers/**`, `stores/**`.
- **Dependencies:** T2 DONE. Runs in parallel with T3 (disjoint files).
- **Deliverables:** `ProblemWorkspacePage.tsx` ≤ 300 lines composing feature components (TopBar, ProblemPane [statement, hints disclosure, rubric ledger, solution, submissions], EditorPane [file tabs, toolbar], ConsolePane [verdict, command window, figure, workspace vars, input], StatusBar); verdict micro-interaction (score count-up + criteria reveal, reduced-motion aware); console empty states; responsive per spec (tabs 768–1023, 3-tab mobile + symbol bar); theme menu notice for forced-dark.
- **Acceptance:** MASTER_PLAN §5; `flows.py` all PASS (Run prints 2450, Submit 10/10); keyboard shortcuts Ctrl/⌘ Enter, Ctrl/⌘ Shift Enter, Esc unchanged; no change to API/engine/worker calls.
- **Validation:** `pnpm --filter @mlab/web typecheck && pnpm --filter @mlab/web build`.

## T5 — Visual QA
- **Agent:** Antigravity · **Status:** ASSIGNED
- **Objective:** Compare `screenshots/before/` vs `screenshots/after/` (and live app at http://localhost:5173) against DESIGN_SYSTEM.md + specs; report concrete, prioritised defects for Codex.
- **Allowed files:** `.ai-coordination/QA_REPORT.md` ("Findings (Antigravity, T5)" section only), `.ai-coordination/screenshots/qa/**`, append to AGENT_HANDOFF.md.
- **Deliverables:** findings table: ID (QA-n), severity (P1 blocks acceptance / P2 visible inconsistency / P3 polish), page + viewport + theme, screenshot reference, what is wrong vs which spec/token line, exact fix (file + selector/component + values). Also: list spec items not implemented.
- **Acceptance:** every finding reproducible from a named screenshot or URL; no code changes.
- **Validation:** `THEME_KEY=mlab_theme python3 tools/ui-snap/snap.py .ai-coordination/screenshots/qa` for any new captures (accounts: 25125053/SinhVien2026, admin/AdminPass123).

## T6 — Fix QA findings
- **Agent:** Codex · **Status:** ASSIGNED
- **Objective:** Resolve all 14 findings in QA_REPORT.md (QA-1…QA-14), P1 first.
- **Allowed files:** all of `apps/web/src/**` and `packages/ui/src/**` (T3/T4 sessions finished; single owner now). Frozen as before: `lib/`, `workers/`, `stores/`, `hooks/`, `apps/api`, `packages/{engine,checks,schemas}`, `content`, `docs`.
- **Deliverables:** each finding fixed as specified (or justified deviation in handoff); QA-14: delete legacy.css rules not referenced by any component (grep-verified), keep the file only if something still uses it.
- **Acceptance:** MASTER_PLAN §5; `flows.py` 16/16; each QA-n marked FIXED/DEVIATED in AGENT_HANDOFF with one line.
- **Validation:** `pnpm --filter @mlab/web typecheck && pnpm --filter @mlab/web build`.
