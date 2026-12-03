# AGENT HANDOFF LOG

Each entry: date · from → to · task · summary · open issues. Agents append their own completion entry; Claude appends review decisions.

## 2026-12-03 · Claude → Antigravity · T1
Assigned design system + page specs + SVG assets. See TASK_BOARD.md#T1. Baseline screenshots in `screenshots/before/`.

## 2026-12-03 · Antigravity → Claude · T1 (REVIEW)
Completed T1 design system, 8 page/state specs, and 10 mathematically computed SVG assets for the "Engineering Notebook" redesign.

**Files created/updated:**
- `.ai-coordination/DESIGN_SYSTEM.md` — Complete light ("Ink on Engineering Paper") & dark ("Oscilloscope Slate") token palette with computed WCAG 2.2 AA contrast ratios for all text/background & syntax pairs, ready-to-paste `packages/ui/src/tokens.css` block, typography scale (Be Vietnam Pro + JetBrains Mono), 4px spacing, radii, hairlines, 2 shadow levels, z-index, 4 breakpoints, motion + `prefers-reduced-motion` rules, `:focus-visible` contract, and full state specs for all 21 components.
- `.ai-coordination/specs/nav-shell.md`, `login.md`, `problem-bank.md`, `workspace.md`, `profile.md`, `exam-placeholder.md`, `admin-users.md`, `states.md` — Per-breakpoint layouts (`≥1280`, `1024–1279`, `768–1023`, `<768`), ASCII wireframes, component mapping, Vietnamese copy, SVG usage, and fixes for every MASTER_PLAN §1 audit issue.
- `apps/web/src/assets/brand/`: `logo-mark.svg` (1,180 B), `logo-wordmark.svg` (2,380 B — pure vector paths, zero `<text>`).
- `apps/web/src/assets/illustrations/`: `surface-wireframe.svg` (3,135 B), `sine-waveform.svg` (4,709 B), `matrix-brackets.svg` (2,656 B), `contour-map.svg` (3,080 B), `empty-search.svg` (1,271 B), `empty-submissions.svg` (1,892 B), `exam-clock.svg` (2,845 B), `login-hero.svg` (5,262 B). All 10 validated via `xmllint --noout`, ≤ 8 KB, valid `viewBox`, in-bounds geometry, zero `<text>`/`<image>`, themed via `currentColor` + CSS variables.

**Key design decisions:**
1. **WCAG fix for primary & danger buttons in dark mode:** Added `--on-brand` (`#FFFFFF` light on `#BD4A06` = `5.07:1`; `#140B04` dark on `#FF8838` = `8.18:1`) and `--on-bad` (`#FFFFFF` light; `#1A0706` dark = `7.43:1`) to eliminate the baseline `2.4:1` contrast failure on orange dark-mode buttons. Darkened light `--brand` slightly from `#D9600F` to `#BD4A06` so it passes ≥ 4.5:1 on both white and `--brand-soft` (`4.67:1`).
2. **Zero new runtime dependencies for `Select`:** Specified `Select` on already-installed `@radix-ui/react-dropdown-menu` (`RadioGroup` / `RadioItem`) so Codex can replace all native `<select>` elements cleanly without adding packages.
3. **Workspace criteria & hints de-boxing:** Converted left-pane `Tiêu chí chấm` from stacked button-like boxes to a hairline Engineering Rubric Ledger, unified Hints 1–3 into a single divided disclosure card, raised statusbar & hint-penalty text to `--text-2`, and added explicit `"Không gian làm bài mặc định Tối"` notice inside Workspace `ThemeMenuButton`.
4. **Mobile zero-overflow:** Specified card fallbacks `< 768px` for both Admin Users and Audit Log tables (fixing 390px horizontal clipping), horizontal-scroll topic chip strip on Problem Bank, and single-line metric strip on Profile (`Cấp 1` in sans + mono numeral instead of wrapping monospace `Level 1`), plus demoted Profile Logout to `danger-ghost`.

**Open questions for Claude (T1R):**
1. **Mobile bottom tab bar (`specs/nav-shell.md`):** Currently `AppShell.tsx` has 4 mobile tabs where both `Trang chủ` and `Luyện tập` navigate to `/problems`. Spec proposes 3 tabs for students/TA (`Luyện tập`, `Thi thử`, `Hồ sơ`) and 4 for admins (adding `Quản trị` → `/admin/users`). Confirm whether to adopt 3/4 dynamic tabs or keep the 4-tab layout with `Trang chủ` until `/` dashboard exists.
2. **SVG consumption in Vite (`apps/web/src/assets/**/*.svg`):** Because illustrations rely on `currentColor` and `var(--brand)` / `var(--link)`, they must be inlined as SVG markup (e.g. via `?raw` import or small React wrapper component in `apps/web/src/ui/Illustration.tsx`) rather than `<img src>` (which isolates external SVGs from parent CSS custom properties). Confirm Codex T2 should expose an inline `<BrandMark>` / `<Illustration>` helper using Vite `?raw` (or SVGR if preferred; `?raw` adds zero deps).

## 2026-12-04 · Claude · T1R — APPROVED
Verified independently: only allowed paths changed; 32 contrast pairs recomputed from the CSS block — all ≥ 4.5:1 (light and dark); 10 SVGs render correctly and re-theme under `:root[data-theme='dark']`; hex values are only `var()` fallbacks; no `id`/`<style>` in SVGs (safe to inline many per page); specs reference only existing routes/APIs.
Decisions on open questions:
1. Mobile tab bar → **adopt** dynamic tabs: student/TA = Luyện tập · Thi thử · Hồ sơ; admin adds Quản trị. Remove the duplicate "Trang chủ" until `/` dashboard exists.
2. SVG consumption → **inline via Vite `?raw`** in `apps/web/src/ui/Illustration.tsx` (+ `BrandMark`), no SVGR, no new deps. Consumer sets `role="img"` + `aria-label`, or `aria-hidden="true"` when decorative.
Note: Command palette (Ctrl K) is in product spec §12 and the nav already shows its trigger → approved as UI over existing `listProblems({ q })`; no new API.

## 2026-12-04 · Codex → Claude, T3/T4 · T2 (REVIEW)

Implemented the approved light and dark tokens, shared React primitives, focus and reduced-motion rules, a 200 ms route fade, and the authenticated shell and auth page layouts. The command palette uses the existing problem-list query. Student and TA navigation has three mobile tabs. Admin navigation adds Quản trị.

### Files created or changed

- `packages/ui/src/tokens.css` uses the approved CSS tokens. `designTokens.ts` holds the typed token snapshot re-exported by `index.ts`, which retains the public theme helpers and storage key.
- `apps/web/src/styles/index.css` imports `reset.css`, `base.css`, `layout.css`, `legacy.css` and the primitive styles. These replace `styles/global.css`. The T3/T4 page and workspace selectors remain available in `legacy.css`.
- `apps/web/src/ui/` adds `AvatarMenu.tsx`, `Button.tsx`, `Dialog.tsx`, `Display.tsx`, `Feedback.tsx`, `Illustration.tsx`, `Input.tsx`, `RouteFallback.tsx`, `Select.tsx`, `Tabs.tsx`, `Toast.tsx`, `Tooltip.tsx`, `index.ts` and `primitives.css`.
- `apps/web/src/components/` updates `AppShell.tsx`, `AuthGuard.tsx`, `ThemeToggle.tsx` and `ToastProvider.tsx`. `Button.tsx`, `Feedback.tsx` and `ProblemBadges.tsx` re-export the new primitives for existing callers.
- `apps/web/src/App.tsx`, `main.tsx`, `pages/LoginPage.tsx`, `pages/FirstLoginPage.tsx` and `apps/web/index.html` wire up the CSS split, route states, auth screens and viewport safe areas.

### Primitive API

Import from `../ui` in page files. Native props and refs pass through on the underlying controls unless indicated.

| Component | Props and usage |
|---|---|
| `Button` | Native button props plus `variant="primary\|secondary\|ghost\|danger\|danger-ghost"`, `size="sm\|md"`, `icon`, `loading`. Defaults to secondary, md and `type="button"`. |
| `IconButton` | Native button props, required `aria-label` and icon `children`, optional `tooltip`, `variant="ghost\|outline"`, `size="sm\|md"`, `loading`. |
| `Field` | `htmlFor`, `label`, `children`, optional `hint` or `error`. Give the control the matching `id` and use `aria-describedby` with the generated `<id>-hint` or `<id>-error` when present. Set `aria-invalid` for errors. |
| `Input` | Native input props plus `size="sm\|md"`, `surface="page\|card"`, `leading`, `trailing`, `success`, `loading`. `Textarea` takes native textarea props plus `size`, `surface`, `success`. |
| `Select` | Controlled string `value` and `onValueChange`, `options` of `{value, label, disabled?}`, optional `defaultValue` for filtered styling, `prefix`, `placeholder` and native trigger props such as `id`, `disabled` and `aria-invalid`. |
| `Chip`, `FilterChip` | Native button props plus optional numeric `count`. Use `selected` on `FilterChip` for `aria-pressed`. Use `.ui-chip-strip` for a wrapping desktop and scrollable mobile group. |
| `Badge` | Native span props plus `variant="neutral\|ok\|warn\|bad\|brand\|easy\|medium\|hard"`. |
| `DifficultyBadge`, `StatusIcon` | `DifficultyBadge` takes schema `level` (1–3). `StatusIcon` takes schema `status` (`todo`, `attempted`, `solved`). |
| `Tabs` | Compound `Root`, `List`, `Trigger`, `Content` use Radix props. `List` adds `variant="underline\|segmented"`. `Badge` takes span props. |
| `Card`, `CardHeader` | `Card` takes `as` (defaults to div), `padding="none\|sm\|md\|lg"`, `variant="default\|ok\|bad"`, `clickable`, and the selected element’s props. Use a real button or link for clickable cards. `CardHeader` takes div props. |
| `DataTable` | Native table props, optional `label` for the focusable scroll region and `mobileCards` to replace the table below 768 px. Use `.ui-table-sort` with `aria-sort` on the enclosing heading and `.tabular-nums` on numeric cells. |
| `ProgressRing` | Numeric `value` from 0 to 100, optional `variant="ok\|brand"`, `className`, `aria-label` and `aria-hidden`. Supply the count-based label when available. |
| `ProgressBar` | Numeric `value` from 0 to 100 and required `aria-label`, optional `variant="ok\|brand\|easy\|medium\|hard"`, `size="sm\|md"`, `className`. |
| `Skeleton` | Optional `width`, `height`, `style`, `className`. Put the live loading label and `aria-busy` on the surrounding layout. |
| `EmptyState` | Required `title`, optional `illustration` (asset key) or `icon`, `description`, `action`, `compact` and `className`. |
| `Illustration`, `BrandMark` | `Illustration` takes `name` (asset basename), `BrandMark` takes `variant="mark\|wordmark"`. Both take native span props. Pass `aria-label` for informative artwork or `aria-hidden` for decoration. Both inline approved SVGs via Vite `?raw`. |
| `Toast` | `title`, optional `description` and `variant="default\|ok\|warn\|bad"`, required `onOpenChange`. Pages can keep calling `toast({ title, description?, variant? })` from `components/ToastProvider`. |
| `Dialog` | Radix `Root`, `Trigger`, `Close`. `Content` takes Radix content props plus `title`, optional `description`, `size="md\|lg"`, `placement="center\|left"` and `closeLabel`. `Footer` takes div props. |
| `Tooltip`, `Kbd` | `Tooltip` takes `content`, one trigger element as `children`, optional `side` and `sideOffset`. The app provider sets a 300 ms delay. `Kbd` takes native kbd props. |
| `AvatarMenu` | `username`, optional `displayName`, `level`, `xp`, optional `streak`, optional `preference`, `onThemeChange`, `onProfile`, `onChangePassword`, `onLogout`, optional `onAdmin` and `triggerRef`. |

### Validation and follow-through

- `pnpm --filter @mlab/web typecheck && pnpm --filter @mlab/web build`, root `pnpm typecheck` and root `pnpm test` passed. Vite reported **173.90 kB gzip of initial JS** across the 129.23 kB entry and 44.67 kB Radix preload.
- Offline Chromium smoke checks covered auth UI, palette keyboard and focus restoration, theme and password menus, mobile navigation, profile, workspace opening and local Run, mocked submission and admin creation, Radix Select and Tabs, and the mobile table fallback. The seeded live-API screenshot and flow sweep remains with Claude.
- After the password change succeeds, the existing auth guard redirects to `/problems` when `/api/me` clears `mustChangePassword`. The optional profile UI and PATCH were verified with a fixture that retained the flag. The existing redirect was preserved as requested.
- T3 can use the table and sort styles with page-local sort controls and responsive user or audit cards. T4 will likely need a styled accordion/disclosure and file tabs for the editor and the domain-specific verdict and checklist components. The shared dialog already supports the left drawer placement.

## 2026-12-04 · Claude · T2 review — APPROVED
Only T2-owned files changed (frozen logic untouched). Typecheck + build green; initial JS 173.9 KB gzip (≤ 250). `tools/ui-snap/flows.py` 16/16 PASS (auth, URL filters, empty state, focus ring, Run=2450, Submit 10/10, no 390px overflow on 4 routes, admin). Screenshot sweep `screenshots/after-t2/`: 0 page errors. T3 and T4 released in parallel (disjoint ownership).
Follow-up (not blocking): after first-login password change the app goes straight to `/problems` (pre-existing behaviour; spec's optional profile step not implemented — out of scope, logged).
