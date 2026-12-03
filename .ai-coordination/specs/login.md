# Spec: Auth Pages (`/login` and `/first-login`)

- **Routes:** `/login` (public), `/first-login` (authenticated with `mustChangePassword`).
- **Scope:** Strictly closed-account model (`docs/SPEC.md` §5.9). No registration, no OAuth, no self-service email reset. Existing APIs: `api.login`, `api.changePassword`, `api.patchMe`.

---

## 1. Layout Grid per Breakpoint

| Breakpoint | `/login` Layout | `/first-login` Layout |
|---|---|---|
| **≥ 1280px (`xl`)** | Full-viewport 2-column split (`grid-template-columns: minmax(0, 1.1fr) minmax(440px, 0.9fr)`), `min-height: 100dvh`. Left: Engineering Notebook specimen panel (`.surface-grid` on `--bg`, `border-right: 1px solid var(--border)`). Right: `--surface-1` canvas with vertically centered `400px` form container + top-right `ThemeMenuButton`. | Centered single-column container (`width: min(460px, 100%)`) on `.surface-grid` `--bg` canvas with top-right `ThemeMenuButton` and subtle 2-step indicator at top of card. |
| **1024–1279px (`lg`)** | Same 2-column split (`1fr 1fr`), specimen padding `36px`, form container `380px`. | Same centered `460px` card. |
| **768–1023px (`md`)** | Single-column centered layout (`--bg` with `.surface-grid`). Compact brand header + `login-hero.svg` (`200px` wide) above `420px` `.auth-card`. | Centered `440px` card. |
| **< 768px (`sm`, 390px)** | Single-column centered (`padding: 20px 16px`). Top-right `ThemeMenuButton` (`top: 12px; right: 12px`). Compact `logo-wordmark.svg` header + `100%` width `.auth-card` (`padding: 24px 18px`). `login-hero.svg` omitted on `< 768px` so login form fits comfortably above the fold. | Single-column centered (`padding: 20px 16px`), `100%` width card (`padding: 24px 18px`). |

---

## 2. ASCII Wireframes

### `/login` — Desktop (`≥ 1024px`)
```text
┌──────────────────────────────────────────┬──────────────────────────────────────────┐
│ [grid bg]                                │                                     [◐]  │
│  [◧ MATLAB Lab]                          │                                          │
│                                          │       Đăng nhập                          │
│  Luyện MATLAB ôn thi cuối kỳ             │       Sử dụng tài khoản do lớp cấp.      │
│                                          │                                          │
│       ┌──────────────────────────┐       │       Tên đăng nhập                      │
│       │     login-hero.svg       │       │       [ 25125053                      ]  │
│       │   3D projected surface   │       │                                          │
│       │   z = sin(r)/r wireframe │       │       Mật khẩu                           │
│       └──────────────────────────┘       │       [ ••••••••••••              👁 ]  │
│                                          │                                          │
│  ── Môi trường thực hành ──────────────  │       [✓] Ghi nhớ đăng nhập 30 ngày      │
│  · Chạy lệnh & vẽ đồ thị trên trình duyệt│                                          │
│  · Chấm tự động theo tiêu chí đề thi     │       [          Đăng nhập            ]  │
│  · Gợi ý 3 nấc và lời giải từng bước     │                                          │
│                                          │       ─────────────────────────────────  │
│                                          │       Chưa có tài khoản hoặc quên mật    │
│  Dự án học tập phi lợi nhuận,            │       khẩu? Liên hệ quản trị viên để     │
│  không liên kết với MathWorks.           │       được cấp lại.                      │
└──────────────────────────────────────────┴──────────────────────────────────────────┘
```

### `/login` — Mobile (`390px`)
```text
┌─────────────────────────────────────┐
│                                [◐]  │
│          [◧ MATLAB Lab]             │
│     Luyện MATLAB ôn thi cuối kỳ     │
│                                     │
│ ┌─────────────────────────────────┐ │
│ │ Tên đăng nhập                   │ │
│ │ [ Ví dụ: 25125053             ] │ │
│ │                                 │ │
│ │ Mật khẩu                        │ │
│ │ [ ••••••••••               👁 ] │ │
│ │                                 │ │
│ │ [✓] Ghi nhớ đăng nhập 30 ngày   │ │
│ │                                 │ │
│ │ [          Đăng nhập          ] │ │
│ │ ─────────────────────────────── │ │
│ │ Chưa có tài khoản hoặc quên mật │ │
│ │ khẩu? Liên hệ quản trị viên...  │ │
│ └─────────────────────────────────┘ │
│ Dự án học tập phi lợi nhuận...      │
└─────────────────────────────────────┘
```

### `/first-login` (Step 1 → Step 2)
```text
┌───────────────────────────────────────────┐
│             [◧ MATLAB Lab]                │
│  ● 1. Đổi mật khẩu  ───  ○ 2. Hồ sơ      │  (step 1 active in --link; step 2 turns step 1 --ok)
├───────────────────────────────────────────┤
│  ℹ Tài khoản của bạn đang dùng mật khẩu   │
│    tạm. Hãy đặt mật khẩu mới để bắt đầu. │
│                                           │
│  Mật khẩu tạm hiện tại                    │
│  [ ••••••••••                       👁 ]  │
│  Mật khẩu mới                             │
│  [ ••••••••••••                     👁 ]  │
│  [████][████][████][░░░░]  Khá mạnh       │
│  Xác nhận mật khẩu mới                    │
│  [ ••••••••••••                        ]  │
│                                           │
│  [       Đặt mật khẩu và tiếp tục      ]  │
└───────────────────────────────────────────┘
```

---

## 3. Component Mapping

| Element | Component | Notes |
|---|---|---|
| Brand header | `logo-wordmark.svg` (or `logo-mark.svg` + `MATLAB Lab` text) | Never uses the legacy orange square + `Terminal` icon. |
| Left hero artwork | `login-hero.svg` (`max-width: 380px`, `aria-hidden="true"`) | Colored via `currentColor` (`--text-2`) and `var(--brand)` / `var(--link)` accents. |
| Theme switcher | `ThemeMenuButton` | Fixed top-right (`16px` desktop, `12px` mobile). |
| Inputs | `Input` + `Field` | Username uses `font-mono` input text for MSSV clarity (`25125053`); Password has trailing `IconButton` (`Eye` / `EyeOff`, `aria-label="Hiện mật khẩu"` / `"Ẩn mật khẩu"`). |
| Remember checkbox | Native `<input type="checkbox">` styled with `accent-color: var(--brand)` + `:focus-visible` ring | Label: `Ghi nhớ đăng nhập 30 ngày`. |
| Primary CTA | `Button` (`variant="primary"`, `width: 100%`) | `Đăng nhập` / `Đặt mật khẩu và tiếp tục` / `Bắt đầu luyện tập`. Note: Dark mode uses dark ink (`--on-brand`) on `--brand` orange for 8.18:1 contrast. |
| Error alert | `.alert.alert-bad` (`role="alert"`) | Leading `AlertCircle` (`16px`), exact API error string (wrong password, 15-min lockout countdown, locked account). |
| Password strength meter | 4-segment bar (`.strength-bar`) | Segments `4px` tall, `--radius-xs`. Colors: `1 = --bad` (`Yếu`), `2 = --warn` (`Trung bình`), `3 = --link` (`Khá mạnh`), `4 = --ok` (`Mạnh`). Label rendered below in matching semantic color (all ≥ 5.5:1 on `--surface-1`). |
| Step indicator (`/first-login`) | Compact horizontal 2-step indicator | `1. Đổi mật khẩu` → hairline connector → `2. Hồ sơ`. Pure presentational indicator tied to existing `step` state (`'password' | 'profile'`). |

---

## 4. Copy & Assets

- **Assets used:**
  - `apps/web/src/assets/brand/logo-mark.svg`
  - `apps/web/src/assets/brand/logo-wordmark.svg`
  - `apps/web/src/assets/illustrations/login-hero.svg` (Desktop/Tablet `/login`)
- **Vietnamese Copy:**
  - Hero subtitle: `Luyện MATLAB ôn thi cuối kỳ`
  - 3 factual specimen bullets (describing existing features only):
    1. `Chạy lệnh MATLAB và xem đồ thị trực tiếp trên trình duyệt`
    2. `Chấm bài tự động theo từng tiêu chí và điểm thành phần`
    3. `Gợi ý 3 nấc theo tiến độ và lời giải mẫu chi tiết`
  - Form heading (`/login`): `Đăng nhập` · helper: `Sử dụng tài khoản do giảng viên hoặc quản trị viên cấp.`
  - Closed-account note: `Chưa có tài khoản hoặc quên mật khẩu? Liên hệ quản trị viên để được cấp lại.`
  - `/first-login` step 1 subtitle: `Đổi mật khẩu lần đăng nhập đầu tiên`
  - `/first-login` step 2 subtitle: `Thiết lập nhanh tài khoản (tùy chọn)`
  - Step 2 buttons: `Bỏ qua` (`ghost`) + `Bắt đầu luyện tập` (`primary`).
