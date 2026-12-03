# Spec: Global Navigation Shell (`AppShell`, `TopNav`, `MobileTabBar`, Command Palette)

- **Applies to routes:** `/problems`, `/exam`, `/me`, `/admin/users` (NOT `/login`, `/first-login`, or `/problems/:slug` which has its own 48px workspace topbar).
- **Existing features only:** Navigation links (`Luyện tập`, `Thi thử`, conditional `Quản trị` for `admin`), Quick Search Command Palette (`Ctrl/⌘ K`), Streak & XP pills, Theme selector (`Sáng` / `Tối` / `Theo hệ thống`), Avatar dropdown (Profile, Change Password dialog, Admin link, Theme selector, Logout), Footer disclaimer.

---

## 1. Layout Grid per Breakpoint

| Breakpoint | TopNav (`height: 52px`) | Main Container | Footer | Bottom Tab Bar |
|---|---|---|---|---|
| **≥ 1280px (`xl`)** | `max-width: 1200px`, `padding: 0 16px`. Left: Logo + Nav links. Right: Search button (`210px` w/ `Ctrl K`) + Streak + XP + Theme toggle + Avatar. | `max-width: 1200px`, `margin: 0 auto`, `padding: 28px 16px 48px`. | Full-width top-bordered bar pinned to bottom via flex column (`min-height: 100dvh`), inner `max-width: 1200px`, `padding: 16px`. | Hidden |
| **1024–1279px (`lg`)** | Same as `xl`; search trigger shrinks smoothly (`180px`). | `padding: 24px 16px 40px`. | Same as `xl`. | Hidden |
| **768–1023px (`md`)** | Left: Logo + Nav links. Right: Compact search button (`Tìm kiếm`, hides `<kbd>`), Theme toggle, Avatar. Streak/XP move into Avatar menu header to avoid crowding. | `padding: 20px 16px 36px`. | Same as `xl`. | Hidden |
| **< 768px (`sm`, 390px)** | `padding: 0 12px`. Left: `logo-mark.svg` (`26px`) + `MATLAB Lab` text (`15px`, weight `700`). Right: Search `IconButton` + Avatar button (`32px`). Nav links, stats, desktop theme icon hidden (theme stays inside Avatar menu). | `padding: 16px 12px 24px`. `.app-shell` adds `padding-bottom: calc(56px + env(safe-area-inset-bottom, 0px))`. | Compact 2-line centered disclaimer, `padding: 12px`. | Visible (`56px` fixed bottom bar, 3 cols student/TA or 4 cols admin). |

> **Footer grounding fix (Audit §1):** `.app-shell` uses `min-height: 100dvh; display: flex; flex-direction: column;` and `<main>` uses `flex: 1;` so the footer always anchors cleanly to the bottom edge without floating mid-screen on short pages. Footer text uses `--text-2` (`12px`) to guarantee ≥ 6.7:1 contrast (fixing low-contrast `--text-3`).

---

## 2. ASCII Wireframes

### Desktop (`≥ 1024px`)
```text
┌───────────────────────────────────────────────────────────────────────────────────────┐
│ [◧] MATLAB Lab   [Luyện tập]  Thi thử  Quản trị   │  🔍 Tìm kiếm  [Ctrl K]  🔥1  ⚡30XP ◐ [HU] │  52px
├───────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                       │
│                          <main> max-width: 1200px, flex: 1                            │
│                                                                                       │
├───────────────────────────────────────────────────────────────────────────────────────┤
│          MATLAB Lab — Dự án học tập phi lợi nhuận, không liên kết với MathWorks.      │
└───────────────────────────────────────────────────────────────────────────────────────┘
```

### Mobile (`< 768px`, 390px)
```text
┌─────────────────────────────────────┐
│ [◧] MATLAB Lab              🔍 [HU] │  52px sticky
├─────────────────────────────────────┤
│                                     │
│   <main> padding: 16px 12px         │
│                                     │
├─────────────────────────────────────┤
│ MATLAB Lab — Dự án học tập phi lợi  │
│ nhuận, không liên kết MathWorks.    │
├───────────┬───────────┬─────────────┤
│ ━━        │           │             │  2px top active bar
│   📖      │    🏆     │     👤      │  56px fixed bottom
│ Luyện tập │  Thi thử  │    Hồ sơ    │  (+ Quản trị if admin)
└───────────┴───────────┴─────────────┘
```

---

## 3. Component Mapping & Interaction

| Region | Primitive (`DESIGN_SYSTEM.md`) | Details / Behaviour |
|---|---|---|
| Brand link | `<Link to="/problems">` | Inline `logo-mark.svg` (`28×28`, `aria-hidden="true"`) + `<span className="brand-text">MATLAB Lab</span>`. Replaces old orange terminal square. |
| Nav links | `NavLink` | `Luyện tập` (`Code2`), `Thi thử` (`Award`), `Quản trị` (`ShieldCheck`, admin only). Active: `--link-soft` bg, `--link` text, weight `600`. |
| Search trigger | `<button>` + `Kbd` | Opens Command Palette `Dialog`. Global listener on `Ctrl/⌘ K`. |
| Stats pills | `.stat-pill` | Streak (`Flame` in `--warn` + `{me.streak}` tabular-nums, `title="Chuỗi ngày luyện tập"`), XP (`Zap` in `--brand` + `{me.xp} XP` in `--brand-soft`, `title="Cấp {level} ({xp}/{nextLevelXp} XP)"`). |
| Theme selector | `ThemeMenuButton` (Radix `DropdownMenu` RadioGroup) | Shows `Sun`/`Moon` icon; menu lists `Sáng`, `Tối`, `Theo hệ thống` with active checkmark. |
| Avatar menu | `AvatarMenu` (Radix `DropdownMenu`) | 2-letter mono initials; header shows displayName + `@username · Cấp {level} · {xp} XP`; items: `Hồ sơ của tôi`, `Đổi mật khẩu`, `Quản lý tài khoản` (admin), Theme radio group, `Đăng xuất` (`--bad`). |
| Command Palette | `Dialog` + `Input` + result buttons | Debounced/live query via existing `api.listProblems({ q })`. Up to 12 results with `StatusIcon`, `{number}. {title}`, topic badge, `DifficultyBadge`. Arrow-key navigable or Tab-focusable with clear `:focus-visible`. Empty state uses `empty-search.svg` (`64px`) + `"Không tìm thấy bài nào khớp."` |
| Change Password | `Dialog` + `Input` (x3) + `Button` | Existing `api.changePassword` flow; shows `alert-bad` inline error; closes + fires `ok` toast on success. |
| Mobile Tab Bar | `MobileTabBar` | `Luyện tập` (`/problems`, `BookOpen`), `Thi thử` (`/exam`, `Award`), `Hồ sơ` (`/me`, `User`), plus `Quản trị` (`/admin/users`, `ShieldCheck`) when `me?.role === 'admin'`. Removes duplicate `Trang chủ` tab that previously also linked to `/problems`. |

---

## 4. Copy & Assets

- **Brand SVG:** `apps/web/src/assets/brand/logo-mark.svg` (`28×28` desktop, `26×26` mobile).
- **Command palette empty state SVG:** `apps/web/src/assets/illustrations/empty-search.svg` (`64×48`).
- **Footer copy:** `MATLAB Lab — Dự án học tập phi lợi nhuận, không liên kết với MathWorks.`
- **Command palette placeholder:** `Nhập tên bài, số bài hoặc chủ đề...`
- **Change password description:** `Sau khi đổi mật khẩu, mọi phiên đăng nhập trên thiết bị khác sẽ bị thu hồi.`
