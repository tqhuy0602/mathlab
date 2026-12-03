# MATLAB Lab — Design System Specification

> **Design Direction:** *Engineering Notebook* — combining Linear's structural restraint and typographic hierarchy, Vercel's component precision, LeetCode's practice ergonomics, and Brilliant's mathematical visual identity, unified into a distinctive MATLAB Lab aesthetic.
> **Audience:** OpenAI Codex (implementation in T2/T3/T4) and Claude Code (review in T1R, acceptance in T7). Every token, state, dimension, and ARIA requirement below is normative.

---

## 1. Visual Identity & Guardrails

### 1.1 Aesthetic Principles
1. **Ink on Engineering Paper (Light) & Oscilloscope Slate (Dark):**
   - Light theme evokes warm archival drafting paper (`#F7F7F5`) with crisp white notebook sheets (`#FFFFFF`), 1px hairline rules (`#DCDEE3`), and deep graphite ink (`#12171F`).
   - Dark theme evokes a calibrated oscilloscope / engineering terminal (`#0C0F14` canvas, `#131720` primary panels, `#ECEFF4` crisp ink).
2. **Single Action Colour:** MATLAB burnt/luminous orange (`--brand`) is reserved exclusively for primary actions (*Đăng nhập*, *Nộp bài*, *Cấp tài khoản*, XP badges, active cursor). Blueprint blue (`--link`) marks navigation selection, active tabs, links, and keyboard focus rings.
3. **Mathematical Honesty:** Visual identity comes from mathematically computed SVG line art (projected 3D `z = f(x,y)` wireframe surfaces, damped sine traces, contour level sets, bracketed matrices) rendered via `currentColor` / CSS variables. Used deliberately in brand marks, login specimen panel, empty states, and placeholder headers — **never** as visual noise behind active code editors or data tables.
4. **Hard Constraints:**
   - **Fonts:** `Be Vietnam Pro` (UI, Vietnamese diacritics) and `JetBrains Mono` (code, numbers, timestamps, coordinates, shortcuts) ONLY. No additional fonts.
   - **Icons:** `lucide-react` ONLY, `strokeWidth={1.75}` (2.0 for tiny checkmarks/chevrons at 12–14px), sizes `14 / 16 / 18 / 20 px`. Zero emoji anywhere in UI copy or chrome.
   - **No glassmorphism** (`backdrop-filter: blur()` prohibited).
   - **No heavy gradients** (flat solid surfaces; hairline borders define elevation).
   - **Maximum 2 shadow levels:** `--shadow-1` (dropdowns, popovers, tooltips, toasts) and `--shadow-2` (dialogs, drawers). Cards and panels use 1px borders, never drop shadows.
   - **No new runtime dependencies:** All interactive primitives build on the already-installed Radix packages (`dialog`, `dropdown-menu`, `tabs`, `tooltip`, `accordion`, `toast`). In particular, `Select` is built with `@radix-ui/react-dropdown-menu` (`RadioGroup` / `RadioItem`).
   - **Zero hard-coded hex colours** outside `packages/ui/src/tokens.css`, `FigureCanvas.tsx` canvas palette helper, and `apps/web/src/assets/**/*.svg` (which themselves use `currentColor` / CSS custom properties).
   - **No inline `style={{}}`** except for runtime-computed values (split-pane percentages, progress bar widths, editor font size, dynamic skeleton dimensions).

---

## 2. Color System & WCAG 2.2 AA Contrast Matrix

### 2.1 Semantic Color Tokens

| Token | Light | Dark | Role / Usage |
|---|---|---|---|
| `--bg` | `#F7F7F5` | `#0C0F14` | Page canvas background |
| `--surface-1` | `#FFFFFF` | `#131720` | Primary card, panel, navbar, table body, modal |
| `--surface-2` | `#F1F2EE` | `#1A202C` | Input fill, table header, row hover, subtle inset |
| `--surface-3` | `#E6E8E2` | `#232B3A` | Secondary button fill, progress track, neutral badge |
| `--border` | `#DCDEE3` | `#293242` | Hairline 1px panel borders, table dividers, rules |
| `--border-subtle` | `#E9EBEF` | `#1F2735` | Internal row rules, ledger dividers |
| `--border-strong` | `#C2C7D0` | `#3B475C` | Control hover border, input focus fallback, split handle |
| `--grid-line` | `rgba(18, 23, 31, 0.045)` | `rgba(236, 239, 244, 0.045)` | Subtle 24px engineering graph-paper grid (auth hero / placeholders only) |
| `--text-1` | `#12171F` | `#ECEFF4` | Primary headings, body text, table titles, code |
| `--text-2` | `#4E5868` | `#9DA8B9` | Secondary labels, subtitles, metadata, status bar, footer |
| `--text-3` | `#6B7585` | `#7A8699` | Placeholders, disabled text, non-essential decorative ticks ONLY |
| `--brand` | `#BD4A06` | `#FF8838` | Primary CTA bg, brand mark accent, XP text/fill, editor caret |
| `--brand-hover` | `#9E3C04` | `#FF9C59` | Primary CTA hover |
| `--brand-active` | `#853103` | `#EB7424` | Primary CTA active/pressed |
| `--brand-soft` | `#FEF4EC` | `#2C1B10` | XP pill background, brand callout tint |
| `--on-brand` | `#FFFFFF` | `#140B04` | Text/icon color inside solid `--brand` button (**dark ink in dark mode!**) |
| `--link` | `#0A5CAD` | `#64B2F5` | Hyperlinks, active nav/tab indicator, focus ring, selected chips |
| `--link-hover` | `#084B8E` | `#84C4FA` | Hover link text |
| `--link-soft` | `#E8F2FC` | `#13273D` | Active nav pill, active filter chip fill, selected drawer item |
| `--ok` | `#0E755F` | `#3AD0AA` | Accepted verdict, solved icon, success text |
| `--ok-soft` | `#E6F5F1` | `#0F2A23` | Success badge/banner background |
| `--warn` | `#965A00` | `#F5BC4E` | Partial verdict, attempted icon, warning text |
| `--warn-soft` | `#FEF4DF` | `#2C220E` | Warning badge/banner background |
| `--bad` | `#BE2E26` | `#FF7569` | Wrong/error verdict, destructive action, validation error |
| `--bad-hover` | `#A0241E` | `#FF8D82` | Destructive button hover |
| `--bad-soft` | `#FDECEB` | `#311616` | Error alert/banner background |
| `--on-bad` | `#FFFFFF` | `#1A0706` | Text/icon inside solid `--bad` button |
| `--easy` | `#0D7868` | `#36CCA9` | Difficulty "Dễ" text & progress bar |
| `--easy-soft` | `#E5F5F2` | `#0F2A24` | Difficulty "Dễ" badge background |
| `--medium` | `#966000` | `#F5BC4E` | Difficulty "Vừa" text & progress bar |
| `--medium-soft` | `#FDF3DC` | `#2C220E` | Difficulty "Vừa" badge background |
| `--hard` | `#BE2E26` | `#FF7569` | Difficulty "Khó" text & progress bar |
| `--hard-soft` | `#FDECEB` | `#311616` | Difficulty "Khó" badge background |
| `--focus-ring` | `#0A5CAD` | `#64B2F5` | Keyboard `:focus-visible` outline |
| `--scrim` | `rgba(12, 15, 20, 0.50)` | `rgba(0, 0, 0, 0.68)` | Dialog/drawer backdrop overlay |

### 2.2 Editor Syntax Tokens

| Token | Light | Dark | Usage |
|---|---|---|---|
| `--code-bg` | `#FFFFFF` | `#131720` | CodeMirror editor canvas |
| `--code-gutter` | `#F7F7F5` | `#0F131B` | Line numbers gutter |
| `--code-active-line` | `#F0F5FC` | `#1A2130` | Active line highlight |
| `--code-selection` | `#CCE1FA` | `#243D5C` | Text selection |
| `--code-keyword` | `#0A54C2` | `#7FB2FF` | `for`, `while`, `if`, `end`, `function`, `syms` |
| `--code-string` | `#8E248E` | `#E39AF2` | `'string'` literals |
| `--code-comment` | `#267036` | `#6FBF7D` | `% comments` (italic) |
| `--code-number` | `#A64D00` | `#F2A65A` | Numeric literals |
| `--code-builtin` | `#00677E` | `#62D0E8` | MATLAB builtins (`plot`, `linspace`, `surf`…) |
| `--code-operator` | `#4E5868` | `#9DA8B9` | Operators & punctuation |

### 2.3 Verified WCAG 2.2 AA Contrast Ratios

Every readable text/background pair clears **≥ 4.5:1** in both themes (computed via WCAG 2.1 relative luminance):

| Foreground → Background | Light Ratio | Dark Ratio | Status |
|---|---|---|---|
| `--text-1` on `--bg` | `16.76:1` | `16.65:1` | AAA |
| `--text-1` on `--surface-1` | `17.98:1` | `15.56:1` | AAA |
| `--text-1` on `--surface-2` | `15.99:1` | `14.16:1` | AAA |
| `--text-1` on `--surface-3` | `14.56:1` | `12.33:1` | AAA |
| `--text-2` on `--bg` | `6.71:1` | `7.98:1` | AA/AAA |
| `--text-2` on `--surface-1` | `7.19:1` | `7.46:1` | AAA |
| `--text-2` on `--surface-2` | `6.40:1` | `6.79:1` | AA |
| `--text-2` on `--surface-3` | `5.82:1` | `5.91:1` | AA |
| `--text-3` on `--surface-1` *(placeholders/disabled only)* | `4.66:1` | `4.87:1` | AA |
| `--on-brand` on `--brand` *(Primary button)* | `5.07:1` | `8.18:1` | AA/AAA |
| `--on-brand` on `--brand-hover` | `6.82:1` | `9.41:1` | AA/AAA |
| `--brand` on `--surface-1` | `5.07:1` | `7.54:1` | AA/AAA |
| `--brand` on `--brand-soft` *(XP badge)* | `4.67:1` | `6.95:1` | AA |
| `--link` on `--surface-1` | `6.67:1` | `7.88:1` | AA/AAA |
| `--link` on `--bg` | `6.22:1` | `8.44:1` | AA/AAA |
| `--link` on `--link-soft` *(Active nav / chip)* | `5.89:1` | `6.66:1` | AA |
| `--ok` on `--surface-1` / `--ok-soft` | `5.63:1` / `5.01:1` | `9.21:1` / `7.84:1` | AA/AAA |
| `--warn` on `--surface-1` / `--warn-soft` | `5.59:1` / `5.11:1` | `10.41:1` / `9.08:1` | AA/AAA |
| `--bad` on `--surface-1` / `--bad-soft` | `5.82:1` / `5.09:1` | `6.83:1` / `6.37:1` | AA |
| `--on-bad` on `--bad` *(Danger button)* | `5.82:1` | `7.43:1` | AA/AAA |
| `--easy` on `--surface-1` / `--easy-soft` | `5.38:1` / `4.78:1` | `8.85:1` / `7.53:1` | AA/AAA |
| `--medium` on `--surface-1` / `--medium-soft` | `5.29:1` / `4.79:1` | `10.41:1` / `9.08:1` | AA/AAA |
| `--hard` on `--surface-1` / `--hard-soft` | `5.82:1` / `5.09:1` | `6.83:1` / `6.37:1` | AA |
| `--surface-1` on `--text-1` *(Inverted tooltip)* | `17.98:1` | `15.56:1` | AAA |
| `--code-keyword` on `--code-bg` | `6.86:1` | `8.30:1` | AA/AAA |
| `--code-string` on `--code-bg` | `7.52:1` | `8.68:1` | AAA |
| `--code-comment` on `--code-bg` | `6.08:1` | `8.05:1` | AA/AAA |
| `--code-number` on `--code-bg` | `5.70:1` | `8.86:1` | AA/AAA |
| `--code-builtin` on `--code-bg` | `6.48:1` | `10.00:1` | AA/AAA |
| `--code-operator` on `--code-bg` | `7.19:1` | `7.46:1` | AAA |

> **Critical Fix vs. Baseline:** In the baseline dark theme, `.btn-primary` placed `#FFFFFF` text on `#FF8A3D` (`2.4:1` — WCAG fail). Using `--on-brand: #140B04` in dark mode raises contrast to `8.18:1` while keeping MATLAB orange crisp and unmistakable. Same for `.btn-danger` (`--on-bad: #1A0706` on `#FF7569`, `7.43:1`). Also, all statusbar, footer, and hint-penalty text MUST use `--text-2` instead of `--text-3`.

---

## 3. Typography Scale

- **Primary UI Font (`--font-sans`):** `'Be Vietnam Pro', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`
- **Monospace Font (`--font-mono`):** `'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`
- **Vietnamese diacritics rule:** Never clip headings with `line-height < 1.25` (stacked accents like `ệ`, `ổ`, `ữ` need vertical headroom). All headings below use ≥ 1.25 ratio.
- **Numerals rule:** Apply `font-variant-numeric: tabular-nums` (`.tabular-nums`) to all counts, scores, percentages, timers, line/column numbers, XP values, and timestamps. Use `--font-mono` for pure numbers/codes/IDs (`25125053`, `10/10`, `00:12`, `main.m`), and `--font-sans` for prose labels (`Cấp 1`, not monospace `Level 1`).

| Role | Token (Size / LH) | Weight | Tracking | Font | Usage |
|---|---|---|---|---|---|
| Display | `32px / 40px` (`1.25`) | `700` | `-0.025em` | Sans | Login hero title, large KPI callout |
| H1 | `24px / 32px` (`1.33`) | `700` | `-0.02em` | Sans | Page titles (`Ngân hàng bài tập`, `Hồ sơ của tôi`), mobile H1 = `20px / 28px` |
| H2 | `18px / 26px` (`1.44`) | `600` | `-0.015em` | Sans | Section headings, workspace problem title (`20px / 28px`, `700`), dialog title |
| H3 / Card Title | `15px / 22px` (`1.47`) | `600` | `-0.01em` | Sans | Card headers (`Tiến độ`, `Cấu trúc đề thi`) |
| Body | `15px / 24px` (`1.60`) | `400` | `0` | Sans | Problem statement Markdown, prose |
| Small / UI | `13px / 20px` (`1.54`) | `400` / `500` | `0` | Sans | Tables, nav items, buttons, inputs, tabs, descriptions |
| Micro / Meta | `12px / 16px` (`1.33`) | `500` / `600` | `+0.01em` | Sans | Badges, chips, table column headers, status bar, footer |
| Eyebrow / Section Tag | `11px / 16px` (`1.45`) | `600` | `+0.06em` | Mono | Uppercase engineering notebook labels (`MÃ ĐỀ`, `TIÊU CHÍ CHẤM`, `BƯỚC 1/2`) |
| Code | `13.5px / 21px` (`1.56`) | `400` | `0` | Mono | CodeMirror editor, Command Window, diff blocks |

---

## 4. Spacing, Layout, Radii, Borders, Shadows, Z-Index & Breakpoints

### 4.1 Spacing (Strict 4px Grid)
`--space-1: 4px`, `--space-2: 8px`, `--space-3: 12px`, `--space-4: 16px`, `--space-5: 20px`, `--space-6: 24px`, `--space-8: 32px`, `--space-10: 40px`, `--space-12: 48px`, `--space-14: 56px`.

### 4.2 Border Radii
- `--radius-xs: 4px` — `<kbd>`, inline code, inner segmented tab pill, strength bar segment
- `--radius-sm: 6px` — buttons, icon buttons, inputs, selects, alerts, check rows, file tabs, tooltips
- `--radius-md: 10px` — cards, panels, dropdown menus, toasts, figure cards, mobile problem cards
- `--radius-lg: 14px` — dialogs, auth card
- `--radius-pill: 999px` — difficulty/status badges, filter chips, stat pills, avatars, progress tracks

### 4.3 Borders & Hairlines
- Standard container border: `1px solid var(--border)`
- Internal list/table hairline divider: `1px solid var(--border-subtle)`
- Interactive border on hover: `1px solid var(--border-strong)`
- Engineering graph-paper background utility (`.surface-grid` — ONLY for login hero panel, exam placeholder header band, and empty-state backdrop):
  ```css
  background-image:
    linear-gradient(to right, var(--grid-line) 1px, transparent 1px),
    linear-gradient(to bottom, var(--grid-line) 1px, transparent 1px);
  background-size: 24px 24px;
  ```

### 4.4 Shadows (Maximum 2 Levels)
- `--shadow-1`: Popovers, dropdown menus, tooltips, toasts.
  - Light: `0 4px 14px rgba(18, 23, 31, 0.08), 0 1px 2px rgba(18, 23, 31, 0.05)`
  - Dark: `0 6px 20px rgba(0, 0, 0, 0.42), 0 1px 3px rgba(0, 0, 0, 0.30)`
- `--shadow-2`: Dialogs, slide-over drawers.
  - Light: `0 18px 42px rgba(18, 23, 31, 0.14), 0 4px 12px rgba(18, 23, 31, 0.07)`
  - Dark: `0 22px 52px rgba(0, 0, 0, 0.60), 0 6px 16px rgba(0, 0, 0, 0.38)`

### 4.5 Z-Index Scale
| Token | Value | Layer |
|---|---|---|
| `--z-base` | `0` | Normal flow |
| `--z-divider` | `5` | Workspace split-pane resize handle |
| `--z-sticky` | `20` | Sticky table headers, sticky progress rail |
| `--z-nav` | `30` | Top navbar, mobile bottom tab bar |
| `--z-overlay` | `50` | Dialog / drawer backdrop scrim |
| `--z-modal` | `51` | Dialog / drawer content |
| `--z-dropdown` | `60` | Radix DropdownMenu / Select popover |
| `--z-tooltip` | `70` | Radix Tooltip |
| `--z-toast` | `80` | Radix Toast viewport |

### 4.6 Breakpoints (4 Tiers)
| Tier | Viewport Width | Label | Layout Behaviour |
|---|---|---|---|
| Desktop Wide | `≥ 1280px` | `xl` | Full 1200px container (`--max-width-reading`), 2-col problem bank + sidebar, split login hero, desktop 2-pane workspace (42%/58%) |
| Desktop Compact | `1024px – 1279px` | `lg` | 1200px fluid with `16px` gutter; problem bank sidebar `248px`; workspace split `40%/60%`; login split 2-col |
| Tablet | `768px – 1023px` | `md` | Single-column reading pages (sidebar stacks cleanly below or compact summary bar above); problem bank hides `Chủ đề` table column; workspace switches to TopBar segmented `Đề bài \| Code` toggle; login single-column centered |
| Mobile | `< 768px` (tested at `390px`) | `sm` | TopNav minimal (Logo, Search icon, Avatar) + 56px fixed `MobileTabBar`; tables switch to stacked mobile cards (zero horizontal scroll); workspace uses 3-tab bar (`Đề \| Code \| Kết quả`) + mobile MATLAB symbol bar |

---

## 5. Motion Tokens & Reduced-Motion Rules

| Token | Value | Usage |
|---|---|---|
| `--dur-fast` | `120ms` | Hover states, focus ring, button press, chip toggle |
| `--dur-med` | `200ms` | Dropdown open, tab underline transition, accordion disclosure, toast enter |
| `--dur-slow` | `320ms` | Dialog/drawer enter, progress bar/ring fill, first-solve XP reveal |
| `--ease-out` | `cubic-bezier(0.16, 1, 0.3, 1)` | Primary deceleration curve (crisp, zero bounce) |
| `--ease-std` | `cubic-bezier(0.2, 0, 0, 1)` | Symmetric state transitions |

### Reduced-Motion Contract (`@media (prefers-reduced-motion: reduce)`)
- Override `--dur-fast: 0ms; --dur-med: 0ms; --dur-slow: 0ms;`.
- Disable keyframe animations on dialogs, drawers, toasts, and skeleton shimmers (skeleton renders as a static `--surface-2` block).
- Keep functional loading indicators (e.g. `.spin` on `Loader2`) slowed to `1.8s steps(8, end)` OR replaced with static opacity pulse so users still perceive active processing without smooth vestibular spin.
- Set `scroll-behavior: auto !important;`.

### Global Focus-Visible Contract
Every focusable element (`button`, `a`, `input`, `textarea`, `[role="tab"]`, `[role="menuitem"]`, `[role="separator"]`, `[tabindex]`) MUST show a high-contrast focus ring on keyboard navigation (`:focus-visible`) and hide it on pointer click (`:focus:not(:focus-visible)`):
```css
:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}
```
Inputs/selects/textareas use an inset-adjacent border + 3px soft ring (`border-color: var(--focus-ring); box-shadow: 0 0 0 3px var(--link-soft); outline: none;`) on `:focus-visible`.

---

## 6. Ready-to-Paste CSS Tokens (`packages/ui/src/tokens.css`)

```css
/* MATLAB Lab Design Tokens — Engineering Notebook System */

:root {
  /* Palette — Light (Ink on Engineering Paper) */
  --bg: #f7f7f5;
  --surface-1: #ffffff;
  --surface-2: #f1f2ee;
  --surface-3: #e6e8e2;

  --border: #dcdee3;
  --border-subtle: #e9ebef;
  --border-strong: #c2c7d0;
  --grid-line: rgba(18, 23, 31, 0.045);

  --text-1: #12171f;
  --text-2: #4e5868;
  --text-3: #6b7585;

  --brand: #bd4a06;
  --brand-hover: #9e3c04;
  --brand-active: #853103;
  --brand-soft: #fef4ec;
  --on-brand: #ffffff;

  --link: #0a5cad;
  --link-hover: #084b8e;
  --link-soft: #e8f2fc;

  --ok: #0e755f;
  --ok-soft: #e6f5f1;
  --warn: #965a00;
  --warn-soft: #fef4df;
  --bad: #be2e26;
  --bad-hover: #a0241e;
  --bad-soft: #fdeceb;
  --on-bad: #ffffff;

  --easy: #0d7868;
  --easy-soft: #e5f5f2;
  --medium: #966000;
  --medium-soft: #fdf3dc;
  --hard: #be2e26;
  --hard-soft: #fdeceb;

  --focus-ring: #0a5cad;
  --scrim: rgba(12, 15, 20, 0.5);

  /* Editor Syntax — Light */
  --code-bg: #ffffff;
  --code-gutter: #f7f7f5;
  --code-active-line: #f0f5fc;
  --code-selection: #cce1fa;
  --code-keyword: #0a54c2;
  --code-string: #8e248e;
  --code-comment: #267036;
  --code-number: #a64d00;
  --code-builtin: #00677e;
  --code-operator: #4e5868;

  /* Typography */
  --font-sans: 'Be Vietnam Pro', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  --font-mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;

  --text-display-size: 32px;
  --text-display-lh: 40px;
  --text-h1-size: 24px;
  --text-h1-lh: 32px;
  --text-h2-size: 18px;
  --text-h2-lh: 26px;
  --text-h3-size: 15px;
  --text-h3-lh: 22px;
  --text-body-size: 15px;
  --text-body-lh: 24px;
  --text-small-size: 13px;
  --text-small-lh: 20px;
  --text-micro-size: 12px;
  --text-micro-lh: 16px;
  --text-eyebrow-size: 11px;
  --text-eyebrow-lh: 16px;
  --text-code-size: 13.5px;
  --text-code-lh: 21px;

  /* Spacing (4px grid) */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --space-8: 32px;
  --space-10: 40px;
  --space-12: 48px;
  --space-14: 56px;

  /* Radii */
  --radius-xs: 4px;
  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 14px;
  --radius-pill: 999px;

  /* Shadows — strictly 2 levels */
  --shadow-1: 0 4px 14px rgba(18, 23, 31, 0.08), 0 1px 2px rgba(18, 23, 31, 0.05);
  --shadow-2: 0 18px 42px rgba(18, 23, 31, 0.14), 0 4px 12px rgba(18, 23, 31, 0.07);

  /* Z-Index */
  --z-base: 0;
  --z-divider: 5;
  --z-sticky: 20;
  --z-nav: 30;
  --z-overlay: 50;
  --z-modal: 51;
  --z-dropdown: 60;
  --z-tooltip: 70;
  --z-toast: 80;

  /* Motion */
  --dur-fast: 120ms;
  --dur-med: 200ms;
  --dur-slow: 320ms;
  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-std: cubic-bezier(0.2, 0, 0, 1);

  /* Layout */
  --max-width-reading: 1200px;
  --navbar-height: 52px;
  --workspace-topbar-height: 48px;
  --statusbar-height: 26px;
  --mobile-tabbar-height: 56px;

  color-scheme: light;
}

:root[data-theme='dark'] {
  /* Palette — Dark (Oscilloscope Slate) */
  --bg: #0c0f14;
  --surface-1: #131720;
  --surface-2: #1a202c;
  --surface-3: #232b3a;

  --border: #293242;
  --border-subtle: #1f2735;
  --border-strong: #3b475c;
  --grid-line: rgba(236, 239, 244, 0.045);

  --text-1: #eceff4;
  --text-2: #9da8b9;
  --text-3: #7a8699;

  --brand: #ff8838;
  --brand-hover: #ff9c59;
  --brand-active: #eb7424;
  --brand-soft: #2c1b10;
  --on-brand: #140b04;

  --link: #64b2f5;
  --link-hover: #84c4fa;
  --link-soft: #13273d;

  --ok: #3ad0aa;
  --ok-soft: #0f2a23;
  --warn: #f5bc4e;
  --warn-soft: #2c220e;
  --bad: #ff7569;
  --bad-hover: #ff8d82;
  --bad-soft: #311616;
  --on-bad: #1a0706;

  --easy: #36cca9;
  --easy-soft: #0f2a24;
  --medium: #f5bc4e;
  --medium-soft: #2c220e;
  --hard: #ff7569;
  --hard-soft: #311616;

  --focus-ring: #64b2f5;
  --scrim: rgba(0, 0, 0, 0.68);

  /* Editor Syntax — Dark */
  --code-bg: #131720;
  --code-gutter: #0f131b;
  --code-active-line: #1a2130;
  --code-selection: #243d5c;
  --code-keyword: #7fb2ff;
  --code-string: #e39af2;
  --code-comment: #6fbf7d;
  --code-number: #f2a65a;
  --code-builtin: #62d0e8;
  --code-operator: #9da8b9;

  --shadow-1: 0 6px 20px rgba(0, 0, 0, 0.42), 0 1px 3px rgba(0, 0, 0, 0.3);
  --shadow-2: 0 22px 52px rgba(0, 0, 0, 0.6), 0 6px 16px rgba(0, 0, 0, 0.38);

  color-scheme: dark;
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme='light']) {
    --bg: #0c0f14;
    --surface-1: #131720;
    --surface-2: #1a202c;
    --surface-3: #232b3a;
    --border: #293242;
    --border-subtle: #1f2735;
    --border-strong: #3b475c;
    --grid-line: rgba(236, 239, 244, 0.045);
    --text-1: #eceff4;
    --text-2: #9da8b9;
    --text-3: #7a8699;
    --brand: #ff8838;
    --brand-hover: #ff9c59;
    --brand-active: #eb7424;
    --brand-soft: #2c1b10;
    --on-brand: #140b04;
    --link: #64b2f5;
    --link-hover: #84c4fa;
    --link-soft: #13273d;
    --ok: #3ad0aa;
    --ok-soft: #0f2a23;
    --warn: #f5bc4e;
    --warn-soft: #2c220e;
    --bad: #ff7569;
    --bad-hover: #ff8d82;
    --bad-soft: #311616;
    --on-bad: #1a0706;
    --easy: #36cca9;
    --easy-soft: #0f2a24;
    --medium: #f5bc4e;
    --medium-soft: #2c220e;
    --hard: #ff7569;
    --hard-soft: #311616;
    --focus-ring: #64b2f5;
    --scrim: rgba(0, 0, 0, 0.68);
    --code-bg: #131720;
    --code-gutter: #0f131b;
    --code-active-line: #1a2130;
    --code-selection: #243d5c;
    --code-keyword: #7fb2ff;
    --code-string: #e39af2;
    --code-comment: #6fbf7d;
    --code-number: #f2a65a;
    --code-builtin: #62d0e8;
    --code-operator: #9da8b9;
    --shadow-1: 0 6px 20px rgba(0, 0, 0, 0.42), 0 1px 3px rgba(0, 0, 0, 0.3);
    --shadow-2: 0 22px 52px rgba(0, 0, 0, 0.6), 0 6px 16px rgba(0, 0, 0, 0.38);
    color-scheme: dark;
  }
}

@media (prefers-reduced-motion: reduce) {
  :root {
    --dur-fast: 0ms;
    --dur-med: 0ms;
    --dur-slow: 0ms;
  }
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
  .skeleton {
    animation: none !important;
    background: var(--surface-2) !important;
  }
  .spin {
    animation: spin 1.8s steps(8, end) infinite !important;
  }
}

/* Base defaults */
*,
*::before,
*::after {
  box-sizing: border-box;
}

html,
body {
  margin: 0;
  padding: 0;
  max-width: 100%;
  overflow-x: clip;
  background-color: var(--bg);
  color: var(--text-1);
  font-family: var(--font-sans);
  font-size: var(--text-body-size);
  line-height: var(--text-body-lh);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

:focus:not(:focus-visible) {
  outline: none;
}
```

---

## 7. Component Specifications

All primitives live in `apps/web/src/ui/` (or re-exported via existing component paths during migration). Every interactive component MUST implement all applicable states below.

### 7.1 `Button`
- **Variants:** `primary` (solid `--brand`, `--on-brand` text), `secondary` (`--surface-1` bg, `1px solid var(--border)` border, `--text-1`), `ghost` (transparent bg, `--text-2`), `danger` (solid `--bad`, `--on-bad` text — reserved for irreversible confirmation inside dialogs & active Stop), `danger-ghost` (transparent bg, `1px solid var(--border)`, `--bad` text — used for calm logout/secondary destructive triggers like Profile logout).
- **Sizes:** `sm` (`height: 30px`, `padding: 0 10px`, `font-size: 13px`, `gap: 6px`), `md` (`height: 36px`, `padding: 0 14px`, `font-size: 13px`, `gap: 6px`). Radius `--radius-sm`, font-weight `600` (primary/danger) or `500` (secondary/ghost).
- **States:**
  - `default`: per variant above.
  - `hover`: `primary` → `--brand-hover`; `secondary` → `--surface-2` + `--border-strong`; `ghost` → `--surface-2` + `--text-1`; `danger` → `--bad-hover`; `danger-ghost` → `--bad-soft` + `border-color: color-mix(in srgb, var(--bad) 40%, transparent)`.
  - `active`: `transform: translateY(0.5px)` (disabled in reduced-motion); `primary` → `--brand-active`.
  - `focus-visible`: `outline: 2px solid var(--focus-ring); outline-offset: 2px`.
  - `disabled`: `opacity: 0.48; cursor: not-allowed; pointer-events: none`.
  - `loading`: disables click (`aria-busy="true"`), swaps leading icon with `Loader2` (`14px`, `.spin`), preserves button width/label to prevent layout jump.
  - `error / success` (optional transient feedback on copy buttons): icon swaps to `Check` (`--ok`) for 1.5s without changing button variant.

### 7.2 `IconButton`
- **Purpose:** Compact square action trigger. **Mandatory** `aria-label` prop; wraps automatically in Radix `Tooltip` (`sideOffset={6}`, shows `tooltip ?? ariaLabel`).
- **Sizes:** `sm` (`28 × 28px`, icon `15px`), `md` (`32 × 32px`, icon `16–17px`). Radius `--radius-sm`.
- **Variants:** `ghost` (default: transparent, `--text-2`), `outline` (`--surface-1`, `1px solid var(--border)`).
- **States:** `default` (`--text-2`) → `hover` (`--surface-2`, `--text-1`) → `active` (`--surface-3`) → `focus-visible` (2px `--focus-ring`, offset 2px) → `disabled` (`opacity: 0.42`, `cursor: not-allowed`) → `loading` (replaces icon with `Loader2`).

### 7.3 `Input` (+ `Textarea` & `Field`)
- **Geometry:** `height: 36px` (`sm`: `32px`), `padding: 0 10px` (`34px` left with leading icon, `36px` right with trailing toggle/clear), radius `--radius-sm`, `font-size: 13px`, `background: var(--surface-1)`, `border: 1px solid var(--border)`, `color: var(--text-1)`.
  - *Note:* Changing input fill from `--surface-2` to `--surface-1` on `--bg` / recessed `--surface-2` inside `--surface-1` cards creates crisp Vercel-like clarity. Specifically: on `--bg` (toolbar filters), inputs are `--surface-1`; inside `--surface-1` (dialogs, auth card), inputs are `--bg` with `1px solid var(--border)` and turn `--surface-1` on focus.
- **Field Anatomy:** `.field` (`gap: 6px`) → `.field-label` (`13px`, weight `500`, `--text-1`) → control → `.field-hint` (`12px`, `--text-2`) or `.field-error` (`12px`, `--bad`, `role="alert"`).
- **States:**
  - `default`: `border: 1px solid var(--border)`. Placeholder color `--text-3`.
  - `hover`: `border-color: var(--border-strong)`.
  - `focus-visible`: `border-color: var(--focus-ring); box-shadow: 0 0 0 3px var(--link-soft); background: var(--surface-1); outline: none`.
  - `disabled` / `readOnly`: `background: var(--surface-2); color: var(--text-3); cursor: not-allowed`.
  - `error` (`aria-invalid="true"`): `border-color: var(--bad); box-shadow: 0 0 0 3px var(--bad-soft)` on focus.
  - `success`: `border-color: var(--ok)` + optional trailing `Check` icon (`--ok`).
  - `loading`: trailing `Loader2` (`14px`, `--text-2`).

### 7.4 `Select` (Radix DropdownMenu RadioGroup)
- **Why:** Replaces ALL native `<select>` elements in `ProblemsPage` and `AdminUsersPage` without adding new npm packages.
- **Anatomy:** Trigger `<button>` matching `Input` height (`36px`), `padding: 0 10px 0 12px`, `border: 1px solid var(--border)`, `background: var(--surface-1)`, radius `--radius-sm`, displaying optional muted prefix (`Độ khó:` in `--text-2`) + selected value (`--text-1`, weight `500`) + trailing `ChevronDown` (`14px`, `--text-2`, rotates `180deg` when `data-state="open"`).
- **Popover:** `DropdownMenu.Content` (`min-width: var(--radix-dropdown-menu-trigger-width)`, `padding: 4px`, `background: var(--surface-1)`, `border: 1px solid var(--border)`, `border-radius: var(--radius-md)`, `box-shadow: var(--shadow-1)`). Uses `DropdownMenu.RadioGroup` + `DropdownMenu.RadioItem` with trailing `Check` (`14px`, `--link`).
- **States:**
  - `default`: `--surface-1`, `--border`.
  - `active/filtered` (when non-default option selected): `border-color: var(--link)`, `background: var(--link-soft)`, value text `--link`.
  - `hover`: `border-color: var(--border-strong)`.
  - `open / focus-visible`: `border-color: var(--focus-ring); box-shadow: 0 0 0 3px var(--link-soft)`.
  - `disabled`: `opacity: 0.5; cursor: not-allowed`.
  - `error`: `border-color: var(--bad)`.
  - `keyboard`: `Enter/Space/ArrowDown` opens, `ArrowUp/ArrowDown` navigates, `Enter` selects, `Esc` closes and restores focus to trigger.

### 7.5 `Chip` / `FilterChip`
- **Geometry:** `height: 30px`, `padding: 0 11px`, `border-radius: var(--radius-pill)`, `font-size: 13px`, `font-weight: 500`, `gap: 6px`, `white-space: nowrap`. Optional `.chip-count` (`font-family: var(--font-mono)`, `font-size: 11.5px`, `.tabular-nums`).
- **Container rule:** Inside a horizontal scroll strip on mobile (`overflow-x: auto; scrollbar-width: none`) or crisp single/two-row wrap with `gap: 6px` on desktop.
- **States:**
  - `default`: `bg: var(--surface-1)`, `border: 1px solid var(--border)`, `color: var(--text-2)`.
  - `hover`: `bg: var(--surface-2)`, `border-color: var(--border-strong)`, `color: var(--text-1)`.
  - `active / selected` (`aria-pressed="true"`): `bg: var(--link-soft)`, `border-color: var(--link)`, `color: var(--link)`, `font-weight: 600`.
  - `focus-visible`: `outline: 2px solid var(--focus-ring); outline-offset: 2px`.
  - `disabled`: `opacity: 0.45; cursor: not-allowed`.

### 7.6 `DifficultyBadge`
- **Copy (never color-only):** `Dễ` (`level=1`), `Vừa` (`level=2`), `Khó` (`level=3`).
- **Geometry:** `display: inline-flex; align-items: center; height: 22px; padding: 0 8px; border-radius: var(--radius-pill); font-size: 12px; font-weight: 600; line-height: 1;`. Optional subtle `1px solid color-mix(in srgb, <fg> 22%, transparent)` border for crisp separation on both themes.
- **Tokens:**
  - `Dễ`: bg `--easy-soft`, text `--easy`.
  - `Vừa`: bg `--medium-soft`, text `--medium`.
  - `Khó`: bg `--hard-soft`, text `--hard`.
- **Non-interactive** (pure status indicator; no hover/focus state unless wrapped in a filter trigger).

### 7.7 `StatusIcon`
- **Purpose:** Visual problem-completion state with accessible label (`aria-label` + `title`).
- **Variants:**
  - `solved`: `CheckCircle2` (`16px`, `strokeWidth={2}`), color `--ok`, label `"Đã giải"`.
  - `attempted`: `CircleDot` (`16px`, `strokeWidth={1.75}`), color `--warn`, label `"Đang làm"`.
  - `todo`: `Circle` (`16px`, `strokeWidth={1.5}`), color `--text-3`, label `"Chưa làm"`.

### 7.8 `Tabs`
- **Built on:** `@radix-ui/react-tabs`.
- **Variant A — Underline Tabs** (Workspace left pane, Console pane, Admin Users/Audit):
  - List: `height: 40px`, `padding: 0 12px`, `gap: 4px`, `border-bottom: 1px solid var(--border)`, `background: var(--surface-1)`.
  - Trigger: `height: 40px`, `padding: 0 10px`, `font-size: 13px`, `font-weight: 500`, `color: var(--text-2)`, `gap: 6px`.
  - Active indicator: `2px` bottom bar in `--link`, text `--text-1` (weight `600`), icon `--link`.
  - Hover: text `--text-1`, subtle background hover `var(--surface-2)` inside inner 28px pill or pure text darkening.
  - Focus-visible: `outline: 2px solid var(--focus-ring); outline-offset: -3px; border-radius: var(--radius-sm)`.
  - Disabled: `opacity: 0.45; cursor: not-allowed`.
  - Optional `.tabs-badge`: `font-mono tabular-nums`, `11px`, `padding: 1px 6px`, `border-radius: var(--radius-pill)`, `bg: var(--surface-3)`, `color: var(--text-2)`.
- **Variant B — Segmented Switcher** (Workspace Tablet `Đề bài | Code`):
  - Track: `bg: var(--surface-2)`, `border: 1px solid var(--border)`, `padding: 2px`, `border-radius: var(--radius-sm)`.
  - Active segment: `bg: var(--surface-1)`, `color: var(--text-1)`, `font-weight: 600`, `border: 1px solid var(--border-subtle)`.

### 7.9 `Card` / `Panel`
- **Base (`default`):** `bg: var(--surface-1)`, `border: 1px solid var(--border)`, `border-radius: var(--radius-md)`, `box-shadow: none`. Padding: `16px` (`sm`), `20px` (`md`), `24px` (`lg`).
- **Interactive (`clickable` — e.g. mobile problem card, mobile user card):**
  - `hover`: `border-color: var(--border-strong); background: var(--surface-1)`.
  - `active`: `background: var(--surface-2)`.
  - `focus-visible`: `outline: 2px solid var(--focus-ring); outline-offset: 2px`.
- **Header strip (optional):** `padding: 12px 16px`, `border-bottom: 1px solid var(--border-subtle)`, eyebrow or H3 title on left, metadata/actions on right.
- **Error / Success Callout Card:** `border-color: color-mix(in srgb, var(--bad|ok) 35%, transparent)`, `background: var(--bad-soft|ok-soft)`.

### 7.10 `Table` / `DataTable`
- **Container:** `.panel.data-table-wrap` (`overflow-x: auto; border-radius: var(--radius-md)`).
- **Header (`thead th`):** `height: 36px`, `padding: 0 12px`, `background: var(--surface-2)`, `border-bottom: 1px solid var(--border)`, `font-size: 12px`, `font-weight: 600`, `color: var(--text-2)`, `text-align: left` (numeric columns right-aligned with `.tabular-nums`).
- **Sortable Header Button:** `display: inline-flex; align-items: center; gap: 4px`. Inactive sort shows muted `ArrowUpDown` (`13px`, `--text-3`); active sort highlights label + `ArrowUp` / `ArrowDown` in `--link` and sets `aria-sort="ascending" | "descending"`.
- **Body Rows (`tbody tr`):** `height: 46px` (compact ledger rhythm), `border-bottom: 1px solid var(--border-subtle)`. Last row no bottom border.
  - `hover`: `background: var(--surface-2)`.
  - `clickable row` (submissions history, workspace variables): `cursor: pointer`, keyboard accessible (`tabIndex={0}` or `<button>` inside primary cell), `:focus-visible` inset ring.
  - `loading`: 6–10 skeleton rows matching exact column widths.
  - `empty`: renders `EmptyState` inside table panel.
  - `mobile (< 768px)`: tables with ≥ 4 columns MUST hide and render stacked interactive `Card` items so 390px viewports never horizontally overflow.

### 7.11 `ProgressRing`
- **Geometry:** SVG `76 × 76px` (`strokeWidth={6}`, `r=35`), track circle in `--surface-3`, active arc in `--ok` (problem mastery) or `--brand` (XP), `strokeLinecap="round"`, rotated `-90deg`.
- **Center label:** `font-mono tabular-nums`, `15px`, `font-weight: 700`, `--text-1` (`Math.round(pct * 100)%`).
- **Accessibility:** `role="img"` + `aria-label="Đã giải {solved} trên {total} bài ({pct}%)"` (or `aria-hidden="true"` when adjacent text states exact fraction).
- **Motion:** `transition: stroke-dashoffset var(--dur-slow) var(--ease-out)`.

### 7.12 `ProgressBar`
- **Geometry:** Track `height: 6px` (or `8px` for XP bar), `border-radius: var(--radius-pill)`, `background: var(--surface-3)`, `overflow: hidden`. Fill uses semantic token (`--easy`, `--medium`, `--hard`, `--brand`, `--ok`).
- **Accessibility:** `role="progressbar"`, `aria-valuenow`, `aria-valuemin={0}`, `aria-valuemax={100}`, `aria-label`.
- **Motion:** `transition: width var(--dur-slow) var(--ease-out)`.

### 7.13 `Skeleton`
- **Default:** `border-radius: var(--radius-sm)`, subtle 2-stop luminance sweep between `--surface-2` and `--surface-3` (`1.6s ease-in-out infinite`). Never uses bright white flashes or heavy gradients.
- **Reduced motion:** Static solid `--surface-2`.
- **Accessibility:** `aria-hidden="true"`; parent loading container has `aria-busy="true"` and `.sr-only` `"Đang tải dữ liệu..."`.

### 7.14 `EmptyState`
- **Layout:** Centered flex column (`padding: 40px 20px` on pages, `24px 16px` inside workspace console panes), `gap: 12px`, `max-width: 420px`, `margin: 0 auto`.
- **Anatomy:**
  1. Visual slot: Line-art SVG illustration (`width: 96–140px`, `aria-hidden="true"`, colored via `currentColor` / `--text-2` + `--brand` accent) OR Lucide icon (`28px`, `strokeWidth={1.5}`, `--text-2`) inside a `48 × 48px` `--surface-2` bordered badge.
  2. Title: `15px / 22px`, weight `600`, `--text-1`.
  3. Description: `13px / 20px`, `--text-2`, 1–2 concise Vietnamese sentences.
  4. Action slot (optional): Single `Button` (`primary` or `secondary`).

### 7.15 `Toast`
- **Built on:** `@radix-ui/react-toast`, viewport pinned `bottom: 16px; right: 16px` (`bottom: 72px` on mobile `< 768px` to clear `MobileTabBar`), `z-index: var(--z-toast)`, `width: min(380px, calc(100vw - 32px))`.
- **Anatomy:** `--surface-1` card, `1px solid var(--border)`, `border-left: 3px solid <variant>`, `border-radius: var(--radius-md)`, `box-shadow: var(--shadow-1)`, `padding: 12px 14px`. Leading semantic Lucide icon (`16px`) + title (`13px`, `600`, `--text-1`) + optional description (`13px`, `--text-2`) + `IconButton` close (`X`, `aria-label="Đóng thông báo"`).
- **Variants:** `default` (`--link` border), `ok` (`--ok`, `CheckCircle2`), `warn` (`--warn`, `AlertTriangle`), `bad` (`--bad`, `XCircle`).
- **Duration:** `4000ms` default (`6000ms` for errors). Pauses on hover/focus.

### 7.16 `Dialog` (+ `Drawer`)
- **Built on:** `@radix-ui/react-dialog`.
- **Overlay:** `position: fixed; inset: 0; z-index: var(--z-overlay); background: var(--scrim)`.
- **Dialog Content:** Centered, `z-index: var(--z-modal)`, `width: min(520px, calc(100vw - 32px))` (`lg`: `760px`), `max-height: calc(100dvh - 48px)`, `background: var(--surface-1)`, `border: 1px solid var(--border)`, `border-radius: var(--radius-lg)`, `box-shadow: var(--shadow-2)`, `padding: 24px` (`18px` on mobile).
- **Drawer Content** (Workspace Problem List): Pinned left `top: 0; bottom: 0; left: 0`, `width: min(380px, 90vw)`, `border-right: 1px solid var(--border)`, `box-shadow: var(--shadow-2)`.
- **Anatomy:** `.dialog-header` (title H2 + close `IconButton` `aria-label="Đóng"`) → `.dialog-desc` (`13px`, `--text-2`) → body → `.dialog-footer` (right-aligned `gap: 8px`, Cancel `ghost` on left, Confirm `primary` or `danger` on right).
- **Focus:** Radix traps focus inside, auto-focuses first input or close button, closes on `Esc` or scrim click, restores focus to trigger.

### 7.17 `Tooltip`
- **Built on:** `@radix-ui/react-tooltip` (`delayDuration={300}`).
- **Styling:** `z-index: var(--z-tooltip)`, `max-width: 280px`, `padding: 5px 9px`, `border-radius: var(--radius-sm)`, `background: var(--text-1)`, `color: var(--surface-1)`, `font-size: 12px`, `line-height: 1.4`, `box-shadow: var(--shadow-1)`. Can include inline `<kbd>` for shortcut hints.

### 7.18 `Kbd`
- **Styling:** `display: inline-flex; align-items: center; padding: 1px 5px; min-height: 20px; border-radius: var(--radius-xs); border: 1px solid var(--border); border-bottom-width: 2px; background: var(--surface-1); color: var(--text-2); font-family: var(--font-mono); font-size: 11px; font-weight: 500; line-height: 1;`.

### 7.19 `AvatarMenu`
- **Trigger:** `32 × 32px` circular button (`border-radius: var(--radius-pill)`), `background: var(--surface-2)`, `border: 1px solid var(--border)`, `color: var(--text-1)`, `font-size: 12px`, `font-weight: 700`, `font-family: var(--font-mono)`, displays 2-letter uppercase initials. `aria-label="Menu tài khoản"`.
- **States:** `hover` (`border-color: var(--border-strong); background: var(--surface-3)`), `open` (`border-color: var(--link)`), `focus-visible` (2px `--focus-ring`).
- **Menu (`DropdownMenu.Content`, `min-width: 224px`):**
  1. Header block: Display name (`13px`, `600`, `--text-1`) + `@username · Cấp {level} · {xp} XP` (`12px`, `--text-2`, `.tabular-nums`).
  2. Navigation items: `Hồ sơ của tôi` (`/me`), `Đổi mật khẩu` (opens dialog), conditional `Quản lý tài khoản` (`/admin/users`, admin only).
  3. Separator + Theme `RadioGroup` (`Sáng`, `Tối`, `Theo hệ thống`) with `Check` indicator.
  4. Separator + `Đăng xuất` (`color: var(--bad)`).

### 7.20 `TopNav`
- **Standard AppShell Navbar:** `height: 52px`, `position: sticky; top: 0; z-index: var(--z-nav)`, `background: var(--surface-1)`, `border-bottom: 1px solid var(--border)`. Inner container `max-width: 1200px`, `padding: 0 16px` (`0 12px` mobile).
- **Left:** Brand link (`logo-mark.svg` `28×28` + `MATLAB Lab` text, never orange terminal square) + nav links (`Luyện tập`, `Thi thử`, conditional `Quản trị`) — active link uses `--link-soft` fill + `--link` text + `font-weight: 600`.
- **Right:** Search trigger (`Tìm kiếm` + `<kbd>Ctrl K</kbd>` on ≥768px; `IconButton` on <768px) + Streak pill + XP pill (≥1024px) + `ThemeMenuButton` (≥768px) + `AvatarMenu`.
- **Workspace TopBar (48px):** Full-bleed edge-to-edge (`padding: 0 12px`). See `specs/workspace.md` for full breakdown.

### 7.21 `MobileTabBar`
- **Visibility:** Displayed ONLY at `< 768px` inside `AppShell` (never in `/login`, `/first-login`, or `/problems/:slug`).
- **Geometry:** `position: fixed; left: 0; right: 0; bottom: 0; z-index: var(--z-nav)`, `height: calc(56px + env(safe-area-inset-bottom, 0px))`, `padding-bottom: env(safe-area-inset-bottom, 0px)`, `background: var(--surface-1)`, `border-top: 1px solid var(--border)`.
- **Items:** 3 equal columns for students/TA (`Luyện tập` `/problems`, `Thi thử` `/exam`, `Hồ sơ` `/me`); 4 equal columns for admin (adds `Quản trị` `/admin/users`).
- **Active state:** Top `2px` indicator bar (`width: 28px`, `--link`, centered at top edge of tab), icon + `11px` label in `--link` (`font-weight: 600`). Inactive in `--text-2`. Focus-visible: inset 2px `--focus-ring`.
