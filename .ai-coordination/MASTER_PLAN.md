# MASTER PLAN — MATLAB Lab UI/UX Redesign

Owner: Claude Code (orchestrator). Branch: `redesign/ui` (from `main` @ 33005b0). No push to remote.

## 1. Baseline audit (Phase 1, done 2026-12-03)

**Stack:** pnpm + Turborepo monorepo. Web = Vite 6 + React 19 + React Router 7 + TanStack Query + Zustand + Radix (dialog, dropdown-menu, tabs, tooltip, accordion, toast) + CodeMirror 6 + KaTeX + lucide-react. Tokens in `packages/ui/src/tokens.css`. No ESLint configured (typecheck + Prettier only). No web tests.

**Routes:** `/login`, `/first-login`, `/problems`, `/problems/:slug`, `/exam` (placeholder), `/me` (placeholder profile), `/admin/users`. `/` → `/problems`.

**Build status:** typecheck + build green; 306 tests green (engine 235, checks 37, api 34). No page errors across 42 baseline screenshots (`screenshots/before/`: 7 pages × 3 viewports × 2 themes).

**Code health issues**
- `styles/global.css` 1812 lines, one file for everything; ~170 inline `style={{}}` across pages → inconsistent spacing/colour.
- `ProblemWorkspacePage.tsx` 1526 lines, `AdminUsersPage.tsx` 1039 lines (monoliths).
- No shared primitive library: buttons/chips/cards re-implemented per page.
- Native `<select>` in ProblemsPage/AdminUsersPage (unstyled OS popups, inconsistent in dark mode).

**Accessibility issues**
- Zero `:focus-visible` rules → keyboard focus invisible on most controls.
- No `prefers-reduced-motion` handling in web CSS.
- Workspace criteria list rows look like disabled buttons (ambiguous affordance).

**Visual / UX issues**
- Generic "admin dashboard" look; brand = orange square with terminal glyph; no mathematical identity.
- Pages are a header + one card on a large empty canvas (problem bank with few rows, profile, exam) — weak hierarchy, footer floats.
- Problem bank: topic chips wrap; filter row mixes input/select/button styles; table rows lack hover preview and density; progress card is the only visual anchor.
- Workspace: hint accordions and criteria rows use heavy bordered boxes; console empty state is a bare string; statusbar low contrast.
- Profile: sparse; monospace "Level 1"; logout as loud red primary.
- Exam placeholder: generic empty state.
- Light theme on workspace is forced dark (by spec) — keep, but the theme toggle there should say so.

## 2. Design direction (set by Claude, detailed by Antigravity)

**"Engineering notebook."** Precise, calm, technical. Graph-paper rhythm (4px grid, hairline rules), ink-on-paper light theme and a deep "oscilloscope" dark theme. MATLAB orange is the single action colour; blue for selection/links. Mathematical identity comes from *real* plots and matrices (surface wireframes, sine/waveform traces, bracketed matrices, contour lines) drawn as crisp SVG line art — used sparingly in brand, login, empty states and section headers, never as decoration on working screens.

Guardrails: no glassmorphism, no heavy gradients, max 2 shadow levels, motion 120–320 ms ease-out with reduced-motion fallback, Vietnamese copy preserved, no emoji, Lucide icons.

## 3. Scope

In scope: global nav/header, problem bank, workspace + editor chrome + console, auth (login/first-login), profile placeholder, exam placeholder, admin users, loading/empty/error/success states, mobile & tablet.
Out of scope (not approved): new features (dashboard, exam engine, plans, paid tiers Free/Plus/Pro), backend/API/engine changes, new routes.

## 4. Phases

| Phase | Owner | Output |
|---|---|---|
| 1 Audit + plan | Claude | this file, TASK_BOARD, FILE_OWNERSHIP, baseline screenshots |
| 2 Design system + specs + assets | Antigravity (T1) | DESIGN_SYSTEM.md, specs/*.md, apps/web/src/assets/** |
| 3 Design review | Claude | approval notes in AGENT_HANDOFF.md |
| 4–5 Implementation | Codex (T2 foundation → T3 pages ∥ T4 workspace) | code |
| 6 Visual QA | Antigravity (T5) | QA_REPORT.md findings + screenshots/after |
| 7 Fixes | Codex (T6) | code |
| 8 Integration + acceptance | Claude | QA_REPORT.md final, CHANGELOG.md, merge decision |

## 5. Global acceptance criteria

1. `pnpm typecheck && pnpm test && pnpm --filter @mlab/web build` green.
2. All existing flows still work (scripted Playwright: login → problem bank filters → workspace Run → Submit → result; admin create user).
3. No page errors in `tools/ui-snap/snap.py` sweep; no horizontal scroll at 390 px.
4. Every interactive element has a visible `:focus-visible` style; icon-only buttons have `aria-label`; text contrast ≥ 4.5:1 (both themes).
5. `prefers-reduced-motion: reduce` disables non-essential motion.
6. Inline `style={{}}` reduced to dynamic values only (sizes/positions computed at runtime).
7. Initial JS ≤ 250 KB gzip (spec §11); no new runtime dependencies without Claude approval.
8. Visual: matches DESIGN_SYSTEM.md tokens; no hard-coded hex colours outside token files and SVG assets.
