# Spec: Problem Workspace (`/problems/:slug`)

- **Route:** `/problems/:slug` (full-viewport IDE layout `height: 100dvh`, does NOT use `AppShell`).
- **Scope:** Existing features only — TopBar (problem list drawer, prev/next/random, Run/Stop, Submit, optional stopwatch, XP pill, ThemeMenuButton w/ workspace-dark notice), Left Pane (`Đề bài` w/ Markdown+KaTeX + Expected + 3-tier Hints + Public Checks, `Lời giải` w/ unlock confirmation, `Bài nộp` w/ detail modal), Right-Top Editor (CodeMirror 6 + multi-file tabs + format/reset/focus/font-size/shortcuts + mobile symbol bar), Right-Bottom Console (`Kết quả chấm`, `Command Window` w/ interactive `>>`, `Figure` w/ PNG download & zoom, `Workspace` w/ variable inspector, conditional `Input`), Bottom Status Bar.
- **Theme rule (MASTER_PLAN §1 & SPEC §4.1):** Workspace defaults to `dark` via `workspaceOverride = 'dark'`. Keep this behavior, AND make the Workspace `ThemeMenuButton` explicitly communicate it.

---

## 1. Layout Grid per Breakpoint

| Breakpoint | TopBar (`48px`) | Workspace Body (`flex: 1; min-height: 0`) | Status Bar (`26px`) |
|---|---|---|---|
| **≥ 1280px (`xl`)** | Left: Logo mark + `Danh sách` + `‹` `›` `⤨`. Center: `Chạy` + `Nộp bài`. Right: Stopwatch + XP pill + Theme toggle. | Horizontal `SplitPane` (`defaultRatio: 0.42`, persisted `mlab_split_h`). Right pane = Vertical `SplitPane` (`defaultRatio: 0.62`, persisted `mlab_split_v`). Focus mode (`F11`) hides TopBar + Left Pane. | Full metadata: Draft status · `Dòng X, Cột Y` \| `Engine {ver}` · `Chạy {ms} ms`. |
| **1024–1279px (`lg`)** | Same as `xl` (`defaultRatio: 0.40`). | Horizontal `SplitPane` (`40% / 60%`) + Right Vertical `SplitPane`. | Same as `xl`. |
| **768–1023px (`md`)** | Left: Logo mark + `Danh sách` + `‹` `›` `⤨` + Segmented switch `[Đề bài \| Code]`. Center: `Chạy` + `Nộp bài`. Right: Stopwatch + Theme toggle (XP hidden to prevent crowding). | Single active pane (`Đề bài` OR Right Vertical `SplitPane` Editor+Console). Running/submitting auto-switches to `Code`. | Same as `xl`. |
| **< 768px (`sm`, 390px)** | Left: Logo mark + overflow `⋯` menu (List, Prev, Next, Random, Theme). Right: `Chạy` + `Nộp bài`. Below TopBar: full-width 3-tab strip (`Đề \| Code \| Kết quả`, `38px`). | Single active view (`statement` / `editor` / `console`). Editor includes sticky bottom `.mobile-symbol-bar` (`; ( ) [ ] . * ^ ' : = %`). Running/submitting auto-switches to `Kết quả`. | Compact: Draft status + `D{line}:C{col}` left \| `Engine {ver}` right. |

---

## 2. ASCII Wireframes

### Desktop (`≥ 1024px`)
```text
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│ [◧] ☰ Danh sách  ‹ › ⤨  │      [▶ Chạy]  [⬆ Nộp bài]      │  ⏱ 00:00  ⚡30 XP  ◐(Tối)  │ 48px
├─────────────────────────┴─────────────┬─────────────────────────────────────────────────┤
│ [Đề bài]  Lời giải  Bài nộp (4)       │ [main.m]  ucln.m            ✨  ⟲  ⤢  ⋯        │ 40px
├───────────────────────────────────────┼─────────────────────────────────────────────────┤
│ ✓  1. Tổng các số chẵn                │  1 │ % Tính tổng các số chẵn                    │
│ [Dễ] [Vòng lặp]  Đề 1·2020–21  10/10  │  2 │ S = 0;                                     │
│                                       │  3 │ for k = 2:2:98                             │
│ Viết chương trình tính S = 2+4+...+98 │  4 │     S = S + k;                             │
│ bằng vòng lặp `for`.                  │  5 │ end                                        │
│                                       │                                                 │
│ ── KẾT QUẢ MONG ĐỢI ────────────── ⌄  ├════════════════════ (4px handle) ═══════════════┤
│ Biến `S` chứa tổng cần tính.          │ [Kết quả chấm] Command Window  Figure  Workspace│ 40px
│                                       ├─────────────────────────────────────────────────┤
│ ── GỢI Ý ───────────────────────────  │ ┌─ ✓ Đúng · 10/10 điểm ──────── +10 XP  14ms ─┐ │
│ ▸ 🔒 Gợi ý 1 · Ý tưởng      −20% XP  │ │  Đạt tất cả tiêu chí chấm.                  │ │
│ ▸ 🔒 Gợi ý 2 · Hàm nên dùng −20% XP  │ └─────────────────────────────────────────────┘ │
│ ▸ 🔒 Gợi ý 3 · Khung code   −20% XP  │ ✓ Giá trị biến S                          7/7   │
│                                       │ ✓ Dùng vòng lặp for                       3/3   │
│ TIÊU CHÍ CHẤM (3)                     │ ✓ Không gọi sum                           0/0   │
│ ───────────────────────────────────── │ [Bài tiếp theo →]  [So với lời giải mẫu]        │
│ Giá trị biến S                 7 điểm │                                                 │
│ Dùng for                       3 điểm │                                                 │
│ Không gọi sum                  0 điểm │                                                 │
├───────────────────────────────────────┴─────────────────────────────────────────────────┤
│ ● Đã lưu nháp  ·  Dòng 4, Cột 13                              Engine 0.1.0 · Chạy 12 ms │ 26px
└─────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Specific Audit Fixes (MASTER_PLAN §1)

### 3.1 Criteria List (`Tiêu chí chấm`) — Fix "Disabled Button" Ambiguity
- **Baseline bug:** Public check rows on the left pane used rounded filled boxes (`background: var(--surface-2); border-radius: 6px; padding: 6px 10px`) stacked vertically, visually indistinguishable from disabled buttons.
- **Redesign:** Render as an **Engineering Rubric Ledger** (`<ul>` with `role="list"`, zero button chrome):
  - Section eyebrow: `TIÊU CHÍ CHẤM ({count})` (`11px`, mono uppercase, tracking `+0.06em`, `--text-2`).
  - Container: top/bottom `1px solid var(--border)` (no filled box background, no card border-radius).
  - Rows: `display: flex; justify-content: space-between; align-items: baseline; padding: 8px 2px; border-bottom: 1px solid var(--border-subtle)`. Left: `•` subtle bullet (`--text-3`) + criterion label (`13px`, `--text-1`). Right: tabular mono weight `{maxScore} điểm` (`12px`, `--text-2`). Clearly read-only specification, zero click affordance.

### 3.2 Hint Accordions & Expected Output — Lighter Notebook Disclosures
- **Baseline bug:** Heavy nested bordered rectangles stacked directly on dark background created visual clutter.
- **Redesign:**
  - `Kết quả mong đợi`: Clean bordered callout with left `2px solid var(--link)` accent bar and subtle `--surface-2` header (`height: 36px`), content on `--surface-1`.
  - `Gợi ý 1–3`: Grouped inside a single unified hairline container (`border: 1px solid var(--border); border-radius: var(--radius-md); overflow: hidden;`) where items are separated by `1px solid var(--border-subtle)` dividers instead of 3 separate floating boxes.
  - Trigger row (`height: 40px`, `padding: 0 12px`, `bg: transparent`, hover `--surface-2`): Lock/Lightbulb icon + `Gợi ý {n} · {title}` + right-aligned penalty pill `(−20% XP)` in `--text-2` (`12px`, clearing 7.4:1 contrast — fixing illegible `--text-3`) + rotating `ChevronDown` (`transition: transform var(--dur-fast)`).

### 3.3 Console Empty States & Interactive Command Window
- **Baseline bug:** Command Window empty state was a bare floating monospace sentence above a dashed divider.
- **Redesign:**
  - **Command Window (no run yet):** Subtle structured prompt cue:
    - Muted comment header in `--code-comment` italic: `% Nhấn Chạy (Ctrl Enter) để chạy main.m, hoặc gõ lệnh trực tiếp bên dưới.`
    - Interactive prompt row anchored cleanly with `>>` in `--brand` (or `--link`), clear focus ring on container when input is focused (`border-color: var(--focus-ring)`).
  - **Kết quả chấm (empty):** `EmptyState` with `matrix-brackets.svg` (`84×56`) + `"Chưa có kết quả chấm"` + `"Nhấn Nộp bài (Ctrl Shift Enter) để chấm với bộ test trên máy chủ."`
  - **Figure (empty):** `EmptyState` with `sine-waveform.svg` (`104×56`) + `"Chưa có đồ thị nào"` + `"Các lệnh plot, bar, surf, mesh, contour sẽ hiển thị tại đây sau khi Chạy."`
  - **Workspace (empty):** `EmptyState` with `matrix-brackets.svg` (`84×56`) + `"Workspace đang trống"` + `"Chạy mã để xem danh sách các biến được tạo ra."`
  - **Bài nộp tab (empty):** `EmptyState` with `empty-submissions.svg` (`88×64`) + `"Chưa có lượt nộp nào"` + `"Nhấn Nộp bài để lưu lịch sử chấm của bạn tại đây."`

### 3.4 Status Bar Contrast
- **Baseline bug:** Low-contrast muted text on 24px bar.
- **Redesign:** Height `26px`, `background: var(--surface-2)`, `border-top: 1px solid var(--border)`, `font-family: var(--font-mono)`, `font-size: 11.5px`, `color: var(--text-2)` (≥ 6.7:1 contrast in both themes).
- Include a `6px` status dot before draft text: `saved` (`--ok`), `saving` (`--link`), `dirty` (`--warn`).

### 3.5 Forced Dark Theme Transparency
- In `ThemeMenuButton` when `workspaceOverride !== null` (i.e. inside `/problems/:slug` before user manually overrides):
  - Trigger tooltip reads: `Giao diện: Tối (mặc định không gian làm bài)`.
  - Top of DropdownMenu displays a subtle info note (`font-size: 11.5px`, `--text-2`, `padding: 6px 10px`, `background: var(--surface-2)`, `border-radius: var(--radius-xs)`, `margin-bottom: 4px`):
    `Không gian làm bài mặc định Tối. Chọn bên dưới để đổi.`
  - Selecting `Sáng`, `Tối`, or `Theo hệ thống` clears `workspaceOverride` and applies the user's choice immediately (already supported by existing `setWorkspaceOverride(null); setPreference(opt.value)`).

---

## 4. Component Mapping & Assets

- **Components:** `TopNav` (48px workspace variant), `Button` (`secondary` Chạy, `primary` Nộp bài, `danger` Dừng), `IconButton`, `Tabs` (left pane + console pane + segmented tablet switch), `SplitPane` (4px divider with `1px` visual rule and `8px` hit-target pseudo-element, highlights `--link` on hover/focus/drag), `MatlabEditor`, `ConsolePanel`, `VerdictBanner`, `CheckList` (grading criteria — clickable ONLY when `hasDetails === true`, otherwise rendered as non-button `<div>` so passed checks don't look clickable!), `FigureCard`, `Dialog` (Drawer, Unlock Solution, Reset Starter, Shortcuts, Submission Detail, Variable Inspector), `Kbd`, `EmptyState`, `Skeleton`.
- **Assets:**
  - `apps/web/src/assets/brand/logo-mark.svg` (`26×26`)
  - `apps/web/src/assets/illustrations/sine-waveform.svg` (Figure empty state)
  - `apps/web/src/assets/illustrations/matrix-brackets.svg` (Workspace & Grade empty state)
  - `apps/web/src/assets/illustrations/empty-submissions.svg` (Submissions tab empty state)
