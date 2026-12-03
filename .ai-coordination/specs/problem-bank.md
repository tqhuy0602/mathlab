# Spec: Problem Bank (`/problems`)

- **Route:** `/problems` (wrapped in `AppShell`).
- **Scope:** Existing API `api.listProblems({ topic, level, status, source, q, sort })` and response `{ items, progress }`. URL-synced query params (`topic`, `level`, `status`, `source`, `q`, `sort`). No invented routes (no `/plans`, no bookmarks backend).

---

## 1. Layout Grid per Breakpoint

| Breakpoint | Grid Structure | Filter Bar | Problem List | Progress Sidebar |
|---|---|---|---|---|
| **≥ 1280px (`xl`)** | `grid-template-columns: minmax(0, 1fr) 272px`, `gap: 24px`. | Single clean horizontal toolbar (`display: flex; gap: 8px; align-items: center`) directly below topic chips. | Full 6-column `DataTable` (`TT`, `Tên bài`, `Chủ đề`, `Nguồn`, `Tỉ lệ`, `Độ khó`). | Sticky right rail (`position: sticky; top: 72px`). |
| **1024–1279px (`lg`)** | `grid-template-columns: minmax(0, 1fr) 248px`, `gap: 20px`. | Same horizontal toolbar; `Nguồn đề` input flexes compactly (`136px`). | Full 6-column `DataTable`. | Sticky right rail. |
| **768–1023px (`md`)** | Single column (`1fr`, `gap: 20px`). | Compact horizontal progress summary strip moves ABOVE the table (or full card directly below); filter bar wraps cleanly into 2 aligned rows (`search` full width row 1; 3 filters + `Ngẫu nhiên` row 2). | 5-column `DataTable` (`Chủ đề` column hidden per spec §5.2; topic appears subtly as muted meta or stays filterable via chips). | Full-width 2-column horizontal layout inside `.progress-card` (Ring left, 3 difficulty bars right). |
| **< 768px (`sm`, 390px)** | Single column (`1fr`, `gap: 16px`). | Topic chips become horizontal scrollable strip (`flex-wrap: nowrap; overflow-x: auto; -webkit-overflow-scrolling: touch; padding-bottom: 4px`) so chips never push the list 3 rows down! Filter bar: Search full width; 2×2 grid below (`Độ khó`, `Trạng thái`, `Nguồn đề`, `Ngẫu nhiên`). | Table hidden → stacked clickable `.mobile-problem-card` list (`gap: 8px`). Zero horizontal overflow. | Full-width `.progress-card` stacked cleanly below list (or compact summary bar). |

---

## 2. ASCII Wireframes

### Desktop (`≥ 1280px`)
```text
┌─ Ngân hàng bài tập ────────────────────────────────────────────── [contour-map accent] ─┐
│  Luyện tập MATLAB theo chủ đề, độ khó và nguồn đề thi.                                  │
├──────────────────────────────────────────────────────────┬──────────────────────────────┤
│ [Tất cả 79] [Cơ bản] [Ma trận] [Vòng lặp] [Hàm] [Vẽ 2D]  │ ┌─ TIẾN ĐỘ ────────────────┐ │
│ [Vẽ 3D] [Symbolic]                                       │ │                          │ │
│                                                          │ │   ╭───╮    34 / 79       │ │
│ [🔍 Tìm tên bài, số bài... ] [Độ khó ▾] [Trạng thái ▾]   │ │   │43%│    Bài đã giải   │ │
│ [Nguồn đề...  ] [⤨ Ngẫu nhiên]   [× Xóa lọc] (if active)│ │   ╰───╯                  │ │
│                                                          │ │  ──────────────────────  │ │
│ ┌────┬──────────────────────┬────────┬─────────┬────┬───┐│ │  Dễ               20/30  │ │
│ │ TT │ Tên bài ↕            │ Chủ đề │ Nguồn   │Tỉ lệ│ĐK││ │  ████████████░░░░░░      │ │
│ ├────┼──────────────────────┼────────┼─────────┼────┼───┤│ │  Vừa              12/35  │ │
│ │ ✓  │ 01. Tổng các số chẵn │ Vòng lặp│Đề 1·20│82% │Dễ ││ │  ███████░░░░░░░░░░░      │ │
│ │    │     Tính S=2+4+...+98│        │         │    │   ││ │  Khó               2/14  │ │
│ │ ◐  │ 14. Hàm Euclid ƯCLN  │ Hàm    │Đề 3·21 │61% │Vừa││ │  ███░░░░░░░░░░░░░░░      │ │
│ └────┴──────────────────────┴────────┴─────────┴────┴───┘│ └──────────────────────────┘ │
└──────────────────────────────────────────────────────────┴──────────────────────────────┘
```

### Mobile (`390px`)
```text
┌─────────────────────────────────────┐
│ Ngân hàng bài tập                   │
│ Luyện MATLAB theo chủ đề & đề thi.  │
│                                     │
│ [Tất cả 2] [Cơ bản] [Ma trận] [Vòng→│  (horizontal scroll strip)
│                                     │
│ [🔍 Tìm tên bài, số bài, thẻ...   ] │
│ [Độ khó ▾        ] [Trạng thái ▾  ] │
│ [Nguồn đề...     ] [⤨ Ngẫu nhiên  ] │
│                                     │
│ ┌─────────────────────────────────┐ │
│ │ ✓  1. Tổng các số chẵn     [Dễ] │ │
│ │    [Vòng lặp]  Đề 1·2020   82%  │ │
│ └─────────────────────────────────┘ │
│ ┌─────────────────────────────────┐ │
│ │ ✓  14. Hàm Euclid tìm ƯCLN [Vừa]│ │
│ │    [Hàm]       Đề 3·2021  100%  │ │
│ └─────────────────────────────────┘ │
│                                     │
│ ┌─ TIẾN ĐỘ ───────────────────────┐ │
│ │  ╭───╮   2 / 2                  │ │
│ │  │100%│  Bài đã giải            │ │
│ │  ╰───╯                          │ │
│ │  Dễ 1/1 ██████  Vừa 1/1 ██████  │ │
│ └─────────────────────────────────┘ │
└─────────────────────────────────────┘
```

---

## 3. Audit Fixes & Visual Hierarchy Details

1. **Page Header Band (reduces empty-canvas feel):**
   - Hairline bottom border (`border-bottom: 1px solid var(--border-subtle); padding-bottom: 16px; margin-bottom: 20px`) with subtle right-aligned `contour-map.svg` (`120×48px`, `opacity: 0.35`, `aria-hidden="true"`, hidden on `< 768px`) to anchor the page with Engineering Notebook identity even when only 2 rows exist in dev.
2. **Unified Filter Bar (replaces mismatched native `<select>`):**
   - All controls share exact `height: 36px`, `border-radius: var(--radius-sm)`, `border: 1px solid var(--border)`.
   - `Độ khó` and `Trạng thái` use the custom Radix `Select` primitive (`DESIGN_SYSTEM.md` §7.4). When a filter is active, its trigger highlights in `--link-soft` / `--link` so active constraints are obvious at a glance.
   - When `hasFilters === true`, render a compact ghost button `Xóa lọc` (`FilterX` icon `14px`) at the end of the filter bar so users can reset filters without waiting for an empty result.
3. **Table Row Density & Hover Preview:**
   - Row height: `50px` (or `54px` when showing 1-line muted `excerpt` preview under title on desktop, OR keep `46px` crisp row with Radix `Tooltip` showing `p.excerpt` on hover/focus — **Decision:** show `p.excerpt` in a crisp 1-line truncated sub-caption on row hover via CSS opacity or keep `Tooltip` on focus/hover so table stays compact and scannable while meeting SPEC §5.2 "hover hiện 2 dòng đầu đề bài"). Specifically: Radix `Tooltip` (`max-width: 340px`, 2-line clamp) on title hover/focus + subtle left accent bar (`box-shadow: inset 2px 0 0 var(--link)`) on row hover!
   - Number prefix (`1.`, `14.`) in `font-mono tabular-nums` (`--text-2`, fixed `min-width: 28px`, inline-block) so problem titles align along a clean vertical axis!
   - `Tỉ lệ` column right-aligned, `font-mono tabular-nums`, `--text-2`.
   - Sort buttons show active column highlighted in `--link` with directional indicator (`aria-sort`).
4. **Right Sidebar Progress Card:**
   - Top eyebrow `TIẾN ĐỘ` (`11px`, mono, uppercase, tracking `+0.06em`, `--text-2`) + hairline divider below ring row.
   - `ProgressRing` (`76×76px`) + large mono fraction `{solved}/{total}` (`22px`, weight `700`) + `"Bài đã giải"` (`13px`, `--text-2`).
   - 3 `ProgressBar` rows (`Dễ`, `Vừa`, `Khó`) with right-aligned mono `done/total`.

---

## 4. Component Mapping & Assets

- **Components:** `AppShell`, `FilterChip`, `Input` (search + source), `Select` (level, status), `Button` (random, clear filters), `DataTable`, `StatusIcon`, `DifficultyBadge`, `Tooltip`, `Card` (mobile problem cards & progress card), `ProgressRing`, `ProgressBar`, `Skeleton`, `EmptyState`.
- **Assets:**
  - `apps/web/src/assets/illustrations/contour-map.svg` — subtle page-header corner watermark (`120×48`, desktop only, `opacity: 0.35`, `aria-hidden="true"`).
  - `apps/web/src/assets/illustrations/empty-search.svg` — empty filter results `EmptyState` (`112×84`).
- **Copy:**
  - Title: `Ngân hàng bài tập` · Subtitle: `Luyện tập MATLAB theo chủ đề, độ khó và nguồn đề thi.`
  - Search placeholder: `Tìm theo tên bài, số bài, thẻ...`
  - Empty filtered: Title `Không có bài nào khớp bộ lọc.` · Desc `Thử bỏ bớt điều kiện lọc hoặc tìm với từ khóa khác.` · CTA `Xóa bộ lọc`.
  - Error state: Title `Không thể tải danh sách bài tập` · Desc `Vui lòng kiểm tra kết nối máy chủ và thử lại.`
