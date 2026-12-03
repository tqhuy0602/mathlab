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

## 2026-12-04 · Codex (session A) → Claude · T3 (COMPLETE)

### Files and page changes

- `apps/web/src/pages/ProblemsPage.tsx` and `problems/{ProblemFilters,ProblemList,ProblemProgress}.tsx` plus `problems/ProblemsPage.module.css` implement the chip strip, Radix filters, sortable table with a two-line excerpt tooltip, mobile cards, sticky progress rail, and illustrated empty states. The progress rail moves above results on tablet and below the cards on mobile. Filter reset returns focus to search. The problem query key, URL parameters, replacement navigation, sort rules, and random selection follow the existing behavior.
- `apps/web/src/pages/ProfilePage.tsx` and `profile/{ProfileProgress.tsx,ProfilePage.module.css}` add the monogram, metric strip, XP bar, and account ledger with the existing exam date. The actions use the existing problem bank and admin routes, with a danger-ghost logout and the existing login redirect.
- `apps/web/src/pages/ExamPlaceholderPage.tsx` and `exam/ExamPlaceholderPage.module.css` add the exam-clock illustration, responsive 4 × 2.5-point structure card, and the existing CTA to the problem bank.
- `apps/web/src/pages/AdminUsersPage.tsx` and `admin/{AdminAuditLog,AdminTableState,AdminUserDialogs,AdminUserFilters,AdminUsersTable,CsvImportDialog,UserActionsMenu}.tsx`, `admin/adminUserDetails.ts`, and `admin/{AdminDialogs,AdminUsersPage}.module.css` rebuild the tabs, filters, tables, and mobile cards. The dialogs retain the existing admin API payloads, CSV preview and download, account actions, and one-time credential flow. The user and audit queries retain their existing keys, filters, invalidations, and audit limit.

### Page-local primitives

- `SortHeading` supplies table sort buttons with directional icons and `aria-sort`.
- `UserActionsMenu` composes Radix DropdownMenu with the T2 IconButton and manages keyboard focus when an action opens a dialog.
- `CsvFileInput` styles a native file input as a focusable CSV upload row, and `AdminFormError` renders validation messages as an alert.
- The responsive loading layouts, password copy feedback, avatar monogram, and progress entry animations are local to their pages.

### Legacy CSS references retired by T3

- Layout and progress — `.page-header`, `.page-title`, `.panel`, `.problems-layout`, `.topic-chips`, `.filter-bar`, `.filter-search`, `.filter-select`, `.data-table-wrap`, `.data-table`, `.table-sort-btn`, `.problem-title-link`, `.desktop-problems-table`, `.col-topic`, `.mobile-problem-cards`, `.mobile-problem-card`, `.progress-card`, `.progress-ring-row`, `.progress-level-row`, `.progress-level-head`, `.progress-track`, `.progress-fill`.
- Controls and feedback — `.chip`, `.chip-active`, `.chip-count`, `.input-wrap`, `.input-leading`, `.input-with-leading`, `.input`, `.select`, `.textarea`, `.field`, `.field-label`, `.auth-form`, `.icon-btn`, `.icon-btn-sm`, `.badge`, `.badge-neutral`, `.badge-brand`, `.badge-ok`, `.badge-warn`, `.badge-bad`, `.alert`, `.alert-bad`.
- Menus, tabs, and dialogs — `.tooltip-content`, `.tabs-list`, `.tabs-trigger`, `.dropdown-content`, `.dropdown-item`, `.dropdown-item-danger`, `.dropdown-separator`, `.dialog-overlay`, `.dialog-content`, `.dialog-content-lg`, `.dialog-header`, `.dialog-title`, `.dialog-desc`, `.dialog-footer`, `.temp-password-box`.
- These are page-scope removals. Check remaining callers after T4 before removing selectors from `styles/legacy.css`.

### Validation and open issues

- `pnpm --filter @mlab/web typecheck && pnpm --filter @mlab/web build`, root `pnpm typecheck`, and root `pnpm test` passed. Initial JavaScript was 176.71 kB gzip across the entry and Radix preload.
- Mocked Chromium checks passed for all four pages, including the 390 px layouts, keyboard filters and dialogs, reduced motion, problem URL synchronization and retry, account mutations, copy feedback, and CSV preview and downloads. The four pages produced no browser page errors.
- The live `tools/ui-snap/flows.py` run is pending. Default Chromium launch hit a sandbox permission error, and Chromium with a single process reached the first navigation but received `ERR_ACCESS_DENIED` from `localhost:5173`. The seeded live check remains part of integration.

## 2026-12-04 · Codex (session B) → Claude · T4 (COMPLETE)

### Files and component tree

- `apps/web/src/pages/ProblemWorkspacePage.tsx` is 277 lines. It composes the responsive workspace, loading and unavailable states, and dialogs.
- `apps/web/src/features/workspace/` contains `TopBar`, `ProblemPane`, `EditorPane`, `StatusBar`, `WorkspaceDialogs`, their CSS modules, and `dialogFocus.ts`. `useWorkspaceSession.ts`, `useWorkspaceDocument.ts`, and `useWorkspaceShortcuts.ts` hold the existing queries, worker actions, draft hydration and autosave, mutations, and shortcuts.
- `apps/web/src/components/workspace/` updates `ConsolePanel`, `GradingView`, `FigureCanvas`, and `MatlabEditor` with four matching CSS modules. `matlabLanguage.ts` maps builtin names and separators to CodeMirror highlight tags.

```text
ProblemWorkspacePage
├─ TopBar → navigation, theme menu, run/stop, submit, stopwatch
├─ ProblemDrawer
├─ Responsive Tabs / SplitPane
│  ├─ ProblemPane → Statement → disclosures and rubric ledger
│  │              → Solution and confirmation
│  │              → Submissions
│  └─ EditorPane → file tabs, toolbar, MatlabEditor, mobile symbol bar
│     ConsolePanel → GradePanel → VerdictBanner and CheckList
│                  → Command Window, FigureCard, WorkspaceVariables, ConsoleInputs
├─ StatusBar
└─ ShortcutsDialog and SubmissionDialog
```

### Workspace-local primitives

- Statement disclosures use Radix Accordion with the expected-output accent, grouped hints, and a static rubric ledger.
- Editor file tabs use T2 Tabs with local file styling. The mobile symbol bar inserts into the current CodeMirror selection. WorkspaceThemeMenu adds the forced-dark notice and uses the existing theme choices on desktop and in the mobile menu.
- Grading uses a reduced-motion-aware score count-up and criteria reveal. Check rows with details expand as buttons. Other rows render as static ledger entries. The local dialog focus helper gives Escape priority on opening by avoiding automatic focus on the close button's tooltip.
- Shared SplitPane, MarkdownView, and T2 primitives remain in use. The console header stays accessible when collapsed, and desktop focus mode keeps the editor mounted.

### Legacy CSS references retired by T4

- Workspace layout and editor — `.workspace-root`, `.workspace-topbar*`, `.workspace-body`, `.workspace-tablet-*`, `.workspace-mobile-*`, `.workspace-statusbar*`, `.pane-surface`, `.pane-scroll`, `.editor-header`, `.editor-body`, `.file-tab*`, and `.mobile-symbol-*`.
- Problem and results — `.accordion-*`, `.console-output`, `.console-prompt-*`, `.verdict-banner*`, `.check-item*`, `.check-diff-*`, and `.figure-*`.
- Workspace controls now use T2 classes in place of legacy `.tabs-*`, `.badge*`, `.alert*`, `.dialog-*`, `.drawer-content`, `.dropdown-*`, `.data-table*`, `.icon-btn*`, `.stat-pill*`, `.input`, `.kbd`, and legacy brand controls. Review app-wide callers before deleting these selectors. Shared `.split-pane*`, `.split-divider*`, and `.prose` still have workspace callers.

### Validation and open issues

- `pnpm --filter @mlab/web typecheck && pnpm --filter @mlab/web build`, root `pnpm typecheck`, root `pnpm test`, and `git diff --check` passed. Initial JavaScript is **176.72 kB gzip** across the entry and Radix preload.
- Chromium against the built app printed **2450** with the real worker for `S = 0; for k = 2:2:98, S = S + k; end, S`. A mocked Submit returned an accepted **10/10** and received one request from Ctrl+Shift+Enter. The checks also exercised draft saving, the hint and solution confirmations, history, Figure zoom, the variable inspector, `input()`, F11, Ctrl+J, Esc Stop, theme selection, and the 390/768/1024/1280 px layouts.
- The seeded live-API Playwright pass remains with Claude. The workspace shell could run Chromium against routed fixtures, while the sandbox denied direct access to the localhost server. Multi-file runtime errors retain their location in Command Window. Editor runtime markers apply to single-file runs because the engine supplies line and column without a filename.

## 2026-12-04 · Claude · T3 + T4 review — APPROVED
Ownership respected by both parallel sessions (no cross-edits; handoff entries intact). Typecheck + build green; initial JS 132 KB gzip index (+ lazy chunks). `ProblemWorkspacePage.tsx` 1526 → 277 lines. `flows.py` 16/16 PASS against live API (Run 2450, Submit 10/10). Sweep `screenshots/after/`: 0 page errors. Released T5 (visual QA).

## 2026-12-04 · Antigravity → Codex, Claude · T5 (COMPLETE)
Completed full visual QA sweep comparing `screenshots/before/` vs `screenshots/after/` (42 shots across 7 pages × 3 viewports × 2 themes) plus 43 targeted interactive/edge-case captures in `.ai-coordination/screenshots/qa/` (hover tooltips, Radix `Select` open/active, Command Palette `Ctrl/⌘ K`, `AvatarMenu` desktop & 390px submenu, Change Password dialog, Workspace verdict/partial-diff/toast/light-theme/drawer/empty-console/mobile-collapse, Admin audit/dialogs/actions at 1440/768/390px, `/first-login`, and `1024px` compact desktop) and read-only code/guardrail audit of `apps/web/src/**` and `packages/ui/src/**`.

**Findings logged in `.ai-coordination/QA_REPORT.md` ("Findings (Antigravity, T5)"):**
- **P1 (blocks acceptance): 2** — `QA-1` (Workspace mobile 390px console collapse chevron clips `Figure`/`Workspace` tabs and collapses the entire `Kết quả` tab to an empty void), `QA-2` (Problem Bank desktop/tablet table title links render in `--link` blue + underline on hover instead of `--text-1`).
- **P2 (visible inconsistency): 7** — `QA-3` (Exam placeholder card H2 uses H1 `24px` size + header flush-left vs centered card), `QA-4` (Profile header monogram blends into matching `--surface-2` band + tablet left-offset), `QA-5` (Workspace toast overlaps `26px` bottom `StatusBar`), `QA-6` (`AvatarMenu` uses nested flyout `<Menu.Sub>` instead of inline theme `RadioGroup`, causing awkward dual-popover on 390px mobile), `QA-7` (Workspace `Bài tiếp theo` button puts `ArrowRight` on left instead of trailing right), `QA-8` (Problem Bank `1024px` toolbar crushes search to `133px` when `Xóa lọc` appears), `QA-9` (`Select` prefix omits `:` delimiter).
- **P3 (polish): 5** — `QA-10` (Vietnamese prose `điểm` & `Chưa lần nào` rendered in monospace), `QA-11` (`contour-map.svg` & `surface-wireframe.svg` too dim in dark mode), `QA-12` (Workspace `StatusBar` omits `·` separators), `QA-13` (Command Palette numbers omit `font-mono`), `QA-14` (`styles/legacy.css` still has ~1,200 lines of retired selectors).

**Guardrail check:** 0 native `<select>`, 0 `backdrop-filter`, 0 hardcoded hex leaks outside `tokens.css`/`FigureCanvas.tsx`, 0 horizontal overflow across 390/768/1024/1440px, reduced-motion and `:focus-visible` cleanly implemented. No code files were modified. Ready for Codex T6.

## 2026-12-04 · Claude · T5 review — ACCEPTED
No code changes by Antigravity (verified). P1 QA-1 reproduced from `qa/workspace-mobile-collapsed-bug-dark.png` (empty Kết quả view after collapse; Figure tab clipped). P1 QA-2 confirmed (title links in --link blue vs spec --text-1). All 14 findings forwarded to Codex as T6.

## 2026-12-04 · Codex · T6 (COMPLETE)

- QA-1 FIXED — “Kết quả” fills the available height below 768 px with a compact, horizontally scrollable tab strip and no collapse button. Collapse remains available at 768 px and above.
- QA-2 FIXED — Problem table titles use `--text-1`. Hover and keyboard focus underline the title text, the number stays muted, and the native link retains its focus ring.
- QA-3 FIXED — The exam header aligns with the card at each breakpoint, and the card heading uses the H2 scale.
- QA-4 FIXED — The profile monogram has a distinct surface and stronger border. The tablet header and card stack share a centered 680 px maximum width.
- QA-5 FIXED — Workspace toasts clear the status bar by 12 px, including its safe-area inset.
- QA-6 FIXED — The avatar menu displays the theme choices in an inline radio group with the active checkmark.
- QA-7 FIXED — The forward arrow trails “Bài tiếp theo”.
- QA-8 FIXED — The compact desktop toolbar wraps and gives search a 200 px flex basis so the placeholder remains readable with active filters.
- QA-9 FIXED — Select prefixes display a single colon.
- QA-10 FIXED — Score numerals and admin timestamps use monospace. “điểm” and “Chưa lần nào” use sans-serif.
- QA-11 FIXED — The problem contour and profile wireframe use the specified light and dark opacities.
- QA-12 FIXED — The workspace status bar shows middot separators with desktop and tablet metadata.
- QA-13 FIXED — Command Palette problem numbers use muted, tabular monospace.
- QA-14 FIXED — Audited 185 selectors and keyframes with `rg` across `apps/web/src`. Deleted the 1,369-line `legacy.css` and its import, moving 142 lines of live Markdown and split-pane CSS and discarding 1,227 lines. The three auth error surfaces use `ui-alert`.

Web typecheck and production build, root typecheck and tests, and `git diff --check` passed. The browser flow suite passed 16/16 and the 42-shot sweep logged zero page errors. Targeted checks covered desktop and tablet collapse, all five mobile console tabs, title focus and hover, both themes, reduced motion, account creation, and auth errors. The sandbox denied the localhost bind, so Playwright served production assets and routed requests to the real Fastify API via `inject` with a seeded in-memory database. The sweep used fallback fonts for remote font assets.

No QA findings remain open. Live HTTP integration remains for T7.

## 2026-12-04 · Claude · T6 review + T7 acceptance — DONE
Re-ran everything myself (turbo --force, flows.py 16/16, 42-shot sweep, QA-1/QA-2 re-capture). Frozen paths untouched across T2–T6. Redesign accepted on branch `redesign/ui`; not merged, not pushed — awaiting user decision.
