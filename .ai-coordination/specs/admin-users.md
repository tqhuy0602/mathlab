# Spec: Admin Users Management (`/admin/users`)

- **Route:** `/admin/users` (admin-only, wrapped in `AppShell`).
- **Scope:** Strictly existing features and APIs:
  - Header with total count + `Nhập CSV` (`secondary`) + `Cấp tài khoản` (`primary`).
  - Tabs: `Tài khoản` (`users`) & `Nhật ký quản trị` (`audit`).
  - Filters: search (`q`), cohort text (`cohort`), role (`roleFilter`), status (`statusFilter`).
  - Actions per user (`DropdownMenu`): Reset temp password, Revoke all sessions, Edit info/role, Lock/Unlock, Soft Delete (type-username confirmation).
  - Dialogs: Create User, One-Time Temp Password (w/ Copy), Edit User, Delete Confirm, Import CSV (file upload + textarea + Preview table + Commit & auto-download CSV).

---

## 1. Layout Grid per Breakpoint

| Breakpoint | Header & Tabs | Filter Bar | Data Display |
|---|---|---|---|
| **≥ 1280px (`xl`)** | Single-row page header: title + mono count left, `[Nhập CSV] [+ Cấp tài khoản]` right. Clean bottom-bordered underline `Tabs` bar (transparent on `--bg`, no floating white box). | Single horizontal flex row: Search (`flex: 1`, min `220px`), Cohort input (`150px`), Role `Select` (`160px`), Status `Select` (`170px`), conditional `Xóa lọc` ghost button. | Full 7-column `DataTable` (`Tên đăng nhập`, `Tên hiển thị`, `Lớp`, `Vai trò`, `Trạng thái`, `Đăng nhập gần nhất`, `Thao tác`). Audit tab: 4-column `DataTable`. |
| **1024–1279px (`lg`)** | Same as `xl`. | Same single row; inputs flex slightly tighter. | Full 7-column `DataTable` with comfortable column padding. |
| **768–1023px (`md`)** | Header wraps actions cleanly below title if narrow; Tabs full width. | 2-row aligned grid: Row 1 = Search + Cohort; Row 2 = Role `Select` + Status `Select`. | Horizontal scroll wrapper allowed on tablet if needed, OR hide `Đăng nhập gần nhất` timestamp to 2 lines; all columns legible without awkward `MTH-\n01` wrapping (`white-space: nowrap` on `Lớp`). |
| **< 768px (`sm`, 390px)** | Header stacks: Title + count on top; `[Nhập CSV]` + `[Cấp tài khoản]` equal-width 2-col grid below. Underline tabs full-width (`2 cols`). | Stacked: Search full-width Row 1; Cohort + Role 2-col Row 2; Status full-width Row 3. | **Tables hidden → stacked User Cards & Audit Cards** (`display: flex; flex-direction: column; gap: 8px`). Zero horizontal overflow at 390px! |

---

## 2. ASCII Wireframes

### Desktop (`≥ 1280px`)
```text
┌─ Quản lý tài khoản  (2) ───────────────────────────────── [⬆ Nhập CSV] [+ Cấp tài khoản] ─┐
│  Cấp tài khoản, nhập danh sách lớp bằng CSV và quản lý phiên đăng nhập.                   │
│                                                                                           │
│  [👥 Tài khoản]   🕒 Nhật ký quản trị                                                     │
├───────────────────────────────────────────────────────────────────────────────────────────┤
│  [🔍 Tìm tên đăng nhập hoặc tên hiển thị... ] [Lớp (MTH-01)] [Vai trò ▾] [Trạng thái ▾]   │
│                                                                                           │
│ ┌──────────────────────┬───────────────┬────────┬───────────┬───────────┬────────────┬───┐│
│ │ Tên đăng nhập        │ Tên hiển thị  │ Lớp    │ Vai trò   │ Trạng thái│ Đăng nhập  │   ││
│ ├──────────────────────┼───────────────┼────────┼───────────┼───────────┼────────────┼───┤│
│ │ 25125053  [MK tạm]   │ Huy           │ MTH-01 │ Sinh viên │ Hoạt động │ 23:34 03/12│ ⋯ ││
│ │ admin                │ Quản trị viên │ —      │ Quản trị  │ Hoạt động │ 23:34 03/12│ ⋯ ││
│ └──────────────────────┴───────────────┴────────┴───────────┴───────────┴────────────┴───┘│
└───────────────────────────────────────────────────────────────────────────────────────────┘
```

### Mobile (`390px`)
```text
┌─────────────────────────────────────┐
│ Quản lý tài khoản (2)               │
│ Cấp tài khoản, nhập CSV & phiên ĐN. │
│ [ ⬆ Nhập CSV    ] [ + Cấp TK      ] │
│                                     │
│   Tài khoản      Nhật ký quản trị   │
│ ━━━━━━━━━━━━━━━                     │
│                                     │
│ [🔍 Tìm tên ĐN hoặc tên hiển thị..] │
│ [Lớp (MTH-01)    ] [Vai trò ▾     ] │
│ [Trạng thái ▾                     ] │
│                                     │
│ ┌─────────────────────────────────┐ │
│ │ 25125053  [Hoạt động]       [⋯] │ │
│ │ Huy · MTH-01 · Sinh viên        │ │
│ │ Đăng nhập: 23:34 03/12/2026     │ │
│ └─────────────────────────────────┘ │
│ ┌─────────────────────────────────┐ │
│ │ admin     [Hoạt động]       [⋯] │ │
│ │ Quản trị viên · Quản trị        │ │
│ │ Đăng nhập: 23:34 03/12/2026     │ │
│ └─────────────────────────────────┘ │
└─────────────────────────────────────┘
```

---

## 3. Audit Fixes & Polish Details

1. **Replace Native `<select>` in Filter Bar & Create/Edit Dialogs:**
   - Use the custom Radix `Select` primitive (`DESIGN_SYSTEM.md` §7.4) for `Vai trò` and `Trạng thái` filters as well as Role inside Create User & Edit User dialogs. Eliminates mismatched OS dropdowns across light and dark modes.
2. **Clean Underline Tabs (No Floating Rounded Box):**
   - Baseline put `.tabs-list` inside a white rounded strip floating on gray `--bg`. Redesign: transparent background with full-width `border-bottom: 1px solid var(--border)` so tabs sit cleanly in the page plane like Linear/Vercel settings.
3. **Eliminate Mobile 390px Table Clipping:**
   - Below `768px`, hide `.data-table-wrap` for both `Tài khoản` and `Nhật ký quản trị` tabs, rendering stacked `.mobile-admin-card` items.
   - Each User Card displays:
     - Row 1: `username` (`font-mono`, weight `600`) + optional `[MK tạm]` badge + status badge (`Hoạt động` / `Đã khóa` / `Đã xóa`) + right-aligned `⋯` `DropdownMenu` trigger (`aria-label="Thao tác với {username}"`).
     - Row 2: `{displayName || '—'} · {cohort || 'Chưa phân lớp'} · {ROLE_LABELS[role]}`.
     - Row 3: `Đăng nhập: {formatDate(lastLoginAt)}` (`font-mono tabular-nums`, `12px`, `--text-2`).
   - Each Audit Log Card displays:
     - Row 1: Action code badge (`font-mono`) + right-aligned timestamp (`12px`, `--text-2`).
     - Row 2: `{actorUsername ?? '—'} → {targetUsername ?? '—'}` (`font-mono`).
4. **Prevent Cohort Cell Breaking (`MTH-01`):**
   - Apply `white-space: nowrap` to `Lớp`, `Vai trò`, `Trạng thái`, and `Đăng nhập gần nhất` columns on desktop/tablet.
5. **Dialog Refinements:**
   - **One-time Temp Password Dialog:** `.temp-password-box` uses `border: 1px dashed var(--brand)`, `background: var(--brand-soft)`, large `18px` mono password text (`user-select: all`), and crisp Copy button with transient `Check` (`--ok`) feedback.
   - **CSV Import Dialog:** Style the `<input type="file">` inside a clean dashed upload drop-row button (`border: 1px dashed var(--border-strong); border-radius: var(--radius-sm); padding: 10px 12px; background: var(--surface-2)`) with `Upload` icon and selected filename indicator rather than a raw unstyled browser file input!

---

## 4. Component Mapping & Assets

- **Components:** `AppShell`, `Tabs` (underline), `Input` (search, cohort, dialog fields), `Select` (role, status), `Button` (`primary`, `secondary`, `ghost`, `danger`), `IconButton`, `DataTable` + mobile `Card` list, `DropdownMenu`, `Dialog` (5 dialogs), `Badge`, `Skeleton`, `EmptyState`, `Toast`.
- **Assets:**
  - `apps/web/src/assets/illustrations/empty-search.svg` — empty filter state in Users tab (`96×72`).
  - `apps/web/src/assets/illustrations/empty-submissions.svg` — empty Audit Log state (`88×64`).
- **Copy:** Preserve all existing Vietnamese labels, role names (`Sinh viên`, `Trợ giảng`, `Quản trị`), status labels (`Hoạt động`, `Đã khóa`, `Đã xóa`), confirmation prompts, and toast messages verbatim.
