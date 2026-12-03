# Spec: Profile Page (`/me`)

- **Route:** `/me` (placeholder profile, wrapped in `AppShell`).
- **Scope:** Existing data from `useMe()` (`displayName`, `username`, `role`, `level`, `xp`, `nextLevelXp`, `streak`, `examDate`) and existing actions (`useLogout()`, `navigate('/problems')`, conditional `navigate('/admin/users')` for admin). No new API endpoints or invented features (no heatmap/badges backend yet — those are noted strictly as upcoming informational copy if needed, never fake charts).

---

## 1. Layout Grid per Breakpoint

| Breakpoint | Grid Structure | Identity & Metrics Card | Secondary Info / Actions Rail |
|---|---|---|---|
| **≥ 1280px (`xl`)** | 2-column balanced engineering dossier (`grid-template-columns: minmax(0, 1.35fr) minmax(0, 0.85fr)`, `gap: 24px`, `align-items: start`). | Left primary card: Identity header band + 3-column aligned metric ledger + XP level progress bar. | Right column: Account & Exam summary card (`examDate` if set, quick navigation to `/problems` and `/admin/users` if admin, calm Logout button). |
| **1024–1279px (`lg`)** | Same 2-column grid (`1.3fr 0.9fr`, `gap: 20px`). | Same. | Same. |
| **768–1023px (`md`)** | Single column (`1fr`, `gap: 16px`, `max-width: 680px`). | Full-width card; 3-column metrics remain horizontal. | Full-width card stacked cleanly below. |
| **< 768px (`sm`, 390px)** | Single column (`1fr`, `gap: 14px`). | Identity header stacks cleanly; 3 metrics use **3-column compact ledger** with short non-wrapping labels (`Cấp`, `XP`, `Chuỗi`) OR 1+2 grid so `"Cấp 1"` NEVER wraps awkwardly onto 2 lines! | Stacked below; action buttons full-width (`min-height: 36px`). |

---

## 2. ASCII Wireframes

### Desktop (`≥ 1024px`)
```text
┌─ Hồ sơ của tôi ─────────────────────────────────────────────────────────────────────────┐
│  Tổng quan tài khoản và tiến độ luyện tập.                                              │
├───────────────────────────────────────────────────┬─────────────────────────────────────┤
│ ┌─ [surface-grid header band] ──────────────────┐ │ ┌─ TÀI KHOẢN & PHIÊN ─────────────┐ │
│ │                                 [surface-     │ │ │                                 │ │
│ │  (HU)  Huy                      wireframe]    │ │ │  Tên đăng nhập       @25125053  │ │
│ │        @25125053  [Sinh viên]                 │ │ │  Vai trò             Sinh viên  │ │
│ ├───────────────────────────────────────────────┤ │ │  Ngày thi cuối kỳ    Chưa đặt   │ │
│ │                                               │ │ │  ─────────────────────────────  │ │
│ │   Cấp độ         Kinh nghiệm     Chuỗi ngày   │ │ │  [ Về ngân hàng bài          ]  │ │
│ │   Cấp 1          ⚡ 30 XP        🔥 1 ngày    │ │ │  [ Quản lý tài khoản ] (admin)  │ │
│ │                                               │ │ │                                 │ │
│ │   ─────────────────────────────────────────   │ │ │  ─────────────────────────────  │ │
│ │   Tiến độ lên Cấp 2              30 / 50 XP   │ │ │  [ ↪ Đăng xuất               ]  │ │
│ │   [██████████████████░░░░░░░░░░░░░░░░░░░░]    │ │ │    (variant: danger-ghost)      │ │
│ └───────────────────────────────────────────────┘ │ └─────────────────────────────────┘ │
└───────────────────────────────────────────────────┴─────────────────────────────────────┘
```

### Mobile (`390px`)
```text
┌─────────────────────────────────────┐
│ Hồ sơ của tôi                       │
│ Tổng quan tài khoản và tiến độ.     │
│                                     │
│ ┌─────────────────────────────────┐ │
│ │ (HU)  Huy                       │ │
│ │       @25125053  [Sinh viên]    │ │
│ ├──────────┬──────────┬───────────┤ │
│ │ Cấp độ   │ XP       │ Chuỗi     │ │
│ │ Cấp 1    │ ⚡ 30    │ 🔥 1 ngày │ │
│ ├──────────┴──────────┴───────────┤ │
│ │ Tiến độ lên Cấp 2    30/50 XP   │ │
│ │ [██████████████░░░░░░░░░░░░░░]  │ │
│ └─────────────────────────────────┘ │
│                                     │
│ ┌─ TÀI KHOẢN & PHIÊN ─────────────┐ │
│ │ Tên đăng nhập         @25125053 │ │
│ │ Vai trò               Sinh viên │ │
│ │ Ngày thi cuối kỳ       Chưa đặt │ │
│ │ ─────────────────────────────── │ │
│ │ [ Về ngân hàng bài            ] │ │
│ │ [ ↪ Đăng xuất                 ] │ │
│ └─────────────────────────────────┘ │
└─────────────────────────────────────┘
```

---

## 3. Audit Fixes (MASTER_PLAN §1)

1. **Eliminate sparse empty-canvas feel:** Splitting into a structured 2-column dossier (Identity & Progress left + Account Ledger & Actions right) balances the 1200px viewport naturally without inventing fake statistics or unbuilt charts.
2. **Fix awkward monospace `"Level 1"` & mobile wrapping:**
   - Replace monospace `Level 1` with Vietnamese `Be Vietnam Pro` `"Cấp "` + mono tabular numeral `{me.level}` (`white-space: nowrap`), e.g. `Cấp 1`.
   - Use hairline internal vertical dividers inside a unified 3-cell metric strip (`.metric-strip`) instead of 3 disconnected nested boxes, so labels (`Cấp độ`, `XP`, `Chuỗi ngày`) and values (`Cấp 1`, `30`, `1 ngày`) stay single-line even at `390px`.
   - Keep `--brand-soft` tint strictly on the `XP` icon/numeral accent (not an entire heavy orange rectangle dominating the card).
3. **Demote loud red Logout button:**
   - Replace `Button variant="danger"` (solid red block) with `Button variant="danger-ghost"` (`border: 1px solid var(--border)`, `--bad` text/icon, hovers to `--bad-soft`). Place a hairline divider above it so Logout is calm, deliberate, and never the loudest visual element on the page.
4. **Initials Avatar Consistency:**
   - Use the user's 2-letter uppercase initials inside a `52 × 52px` bordered monogram badge (`font-mono`, `font-weight: 700`, `--surface-2`) matching the navbar avatar, rather than a generic empty person outline icon.

---

## 4. Component Mapping & Assets

- **Components:** `AppShell`, `Card` (x2), `ProgressBar` (XP bar, `height: 8px`, `--brand` fill), `Button` (`secondary` Về ngân hàng bài, `secondary` Quản lý tài khoản for admin, `danger-ghost` Đăng xuất), `Skeleton` (loading layout mirroring both cards).
- **Assets:**
  - `apps/web/src/assets/illustrations/surface-wireframe.svg` — subtle architectural accent (`132×72px`, `opacity: 0.30`, right side of Identity Card header band on ≥ 768px, hidden on `< 768px`, `aria-hidden="true"`).
- **Copy:**
  - Header: `Hồ sơ của tôi` · `Tổng quan tài khoản và tiến độ luyện tập.`
  - Metrics: `Cấp độ` (`Cấp {me.level}`), `XP` (`{me.xp}`), `Chuỗi ngày` (`{me.streak} ngày`).
  - Level bar: `Tiến độ lên Cấp {me.level + 1}` · `{me.xp} / {me.nextLevelXp} XP`.
  - Account ledger rows:
    - `Tên đăng nhập` → `@{me.username}` (mono)
    - `Vai trò` → `Sinh viên` / `Trợ giảng` / `Quản trị viên`
    - `Ngày thi cuối kỳ` → formatted `dd/MM/yyyy` if `me.examDate` is set, else `Chưa đặt`
  - Actions: `Về ngân hàng bài`, `Quản lý tài khoản` (admin only), `Đăng xuất`.
  - Note: Password change remains accessible via Avatar Menu → `Đổi mật khẩu` (existing `AppShell` dialog).
