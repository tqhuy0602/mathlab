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
