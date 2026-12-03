# Spec: Cross-Cutting System States (Loading, Empty, Error, Success, Focus & Motion)

> Governs consistent behavioral and visual feedback across all 7 routes (`/login`, `/first-login`, `/problems`, `/problems/:slug`, `/exam`, `/me`, `/admin/users`).

---

## 1. Loading States

| Surface | Treatment | Layout Stability & Accessibility |
|---|---|---|
| **Route lazy-load fallback** (`App.tsx` `RouteFallback`) | Centered skeleton layout matching target chrome (top bar `48px` + 2-column content skeleton). No raw unstyled inline container. | Parent has `role="status" aria-live="polite" aria-busy="true"` + `.sr-only` `"Đang tải trang..."`. |
| **Problem Bank (`/problems`)** | 8–10 table skeleton rows matching column proportions (`20px` icon, `42%` title, `14%` topic, `16%` source, `8%` rate, `48px` badge) + right-rail Progress Card skeleton (`76×76` circle + 3 bar rows). On `<768px`, 5 stacked card skeletons (`76px` tall). | Zero CLS when real rows hydrate. |
| **Workspace (`/problems/:slug`)** | TopBar skeleton (`48px`) + 42%/58% split panel skeletons (left statement lines, right editor + console). | Full `100dvh` frame preserved. |
| **Profile (`/me`)** | 2-column skeleton mirroring Identity Card + Account Card (`1-col` on `<1024px`). | Zero CLS. |
| **Admin Users (`/admin/users`)** | 6 table row skeletons (or 4 mobile card skeletons on `<768px`). Audit tab: 5 row skeletons. | Zero CLS. |
| **Inline Button Actions** (`Đăng nhập`, `Nộp bài`, `Tạo tài khoản`, `Xem trước`, `Mở Gợi ý`) | `Button loading={true}` replaces leading icon with `Loader2` (`14px`, `.spin`), disables pointer events, sets `aria-busy="true"`. | Never collapses button width or hides label. |
| **Code Execution (`Chạy`)** | TopBar swaps `Chạy` (`secondary`) → `Dừng` (`danger`, `Square` icon, `Esc`). Command Window shows `Đang chạy...` with pulsing cursor dot (static in reduced-motion). | User can abort anytime via `Dừng` or `Esc`. |
| **Server Grading (`Nộp bài`)** | `Nộp bài` button shows `loading`; Console switches to `Kết quả chấm` tab and displays compact inline status card (`Loader2` + `"Đang chấm bài trên máy chủ..."` + 3 subtle check-row skeletons). | Immediate visual acknowledgment (<100ms). |

---

## 2. Empty States

Every empty state follows the `EmptyState` primitive (`DESIGN_SYSTEM.md` §7.14): line-art SVG illustration (from `apps/web/src/assets/illustrations/`, `aria-hidden="true"`) + concise H3 title + 1–2 line Vietnamese explanation + at most ONE action button.

| Location | Illustration Asset | Title | Description | Action |
|---|---|---|---|---|
| Problem Bank (filtered, 0 hits) | `empty-search.svg` (`112×84`) | `Không có bài nào khớp bộ lọc.` | `Thử bỏ bớt điều kiện lọc hoặc tìm với từ khóa khác.` | `Button secondary`: `Xóa bộ lọc` |
| Problem Bank (empty DB) | `matrix-brackets.svg` (`96×64`) | `Chưa có bài tập nào.` | `Chưa có bài tập nào trong hệ thống.` | — |
| Command Palette (0 hits) | `empty-search.svg` (`72×54`) | `Không tìm thấy bài nào khớp.` | `Thử nhập số bài hoặc từ khóa ngắn hơn.` | — |
| Workspace — Kết quả chấm | `matrix-brackets.svg` (`88×58`) | `Chưa có kết quả chấm` | `Nhấn Nộp bài (Ctrl Shift Enter) để chấm với bộ test trên máy chủ.` | — |
| Workspace — Figure | `sine-waveform.svg` (`108×56`) | `Chưa có đồ thị nào` | `Các lệnh plot, bar, surf, mesh, contour sẽ hiển thị tại đây sau khi Chạy.` | — |
| Workspace — Workspace vars | `matrix-brackets.svg` (`88×58`) | `Workspace đang trống` | `Chạy mã để xem danh sách các biến được tạo ra.` | — |
| Workspace — Bài nộp | `empty-submissions.svg` (`88×64`) | `Chưa có lượt nộp nào` | `Nhấn Nộp bài để lưu lịch sử chấm của bạn tại đây.` | — |
| Workspace — Lời giải locked | Lucide `Lock` in `48×48` framed badge | `Lời giải đang khóa` | `Xem lời giải thì bài này không được cộng XP. Thử mở thêm một gợi ý trước nhé?` | `Button secondary`: `Xem lời giải` |
| Admin Users (0 filtered) | `empty-search.svg` (`96×72`) | `Không có tài khoản nào khớp bộ lọc` | `Thử thay đổi từ khóa tìm kiếm hoặc đặt lại bộ lọc.` | `Button secondary`: `Xóa bộ lọc` |
| Admin Audit Log (empty) | `empty-submissions.svg` (`88×64`) | `Chưa có nhật ký quản trị` | `Các thao tác cấp, khóa hoặc chỉnh sửa tài khoản sẽ được ghi lại tại đây.` | — |
| Exam Placeholder (`/exam`) | `exam-clock.svg` (`160×160`) | `Phòng thi mô phỏng đang được hoàn thiện` | See `specs/exam-placeholder.md` | `Button primary`: `Về ngân hàng bài` |

---

## 3. Error States

Follows `docs/SPEC.md` §13 microcopy voice: calm, active, non-blaming, structured as **what happened + why + next step**.

| Error Type | Visual Pattern | Placement & Recovery |
|---|---|---|
| **Form / Auth Validation** (wrong credentials, lockout countdown, weak password, duplicate username) | `.alert.alert-bad` (`--bad-soft` bg, `1px solid color-mix(in srgb, var(--bad) 32%, transparent)`, leading `AlertCircle` `16px`, `--bad` text, `role="alert"`). | Top of form (or inline `.field-error` directly under invalid `Input` with `aria-invalid="true"` + `aria-describedby`). |
| **Page Fetch Failure** (Problems list, Problem 404/500) | `EmptyState` inside `.panel` using `AlertTriangle` (`28px`, `--bad`) + clear message + recovery button (`Thử lại` refetching TanStack Query, or `Về ngân hàng bài` on 404). | Replaces content area cleanly; navbar stays interactive. |
| **MATLAB Syntax / Runtime Error** (Run in browser) | Inline `.alert.alert-bad` at top of Command Window (`font-mono`, `12.5px`, showing line/column + Vietnamese explanation) AND CodeMirror red squiggle + gutter error marker. | Non-destructive; user edits directly and presses `Ctrl Enter`. |
| **Grading Failed / Partial / Wrong** | `VerdictBanner` (`warn` for `partial`/`requirement`, `bad` for `wrong`/`syntax_error`/`runtime_error`/`timeout`) + auto-expanded failing rows in `CheckList` showing side-by-side `Mong đợi` vs `Của bạn` diff boxes and `Gợi ý sửa`. | Console `Kết quả chấm` tab. |
| **Transient Action Error** (network drop on submit, unlock hint, admin mutation) | Radix `Toast` (`variant="bad"`, `duration: 6000ms`) with title + API error description. | Bottom-right (clears mobile tab bar on `<768px`). |

---

## 4. Success States

| Event | Visual Pattern | Motion & Sound |
|---|---|---|
| **First-time Accepted Submission (`10/10` + XP)** | `VerdictBanner` (`ok`, `--ok-soft` bg, `CheckCircle2`), `+{xpAwarded} XP` pill in `--brand-soft`/`--brand` with crisp scale-in (`200ms --ease-out`), `Toast` (`variant="ok"`, `"Đúng rồi! +{xpAwarded} XP"`), action row with `Bài tiếp theo →` (`primary`) & `So với lời giải mẫu` (`secondary`). **No confetti / full-screen fireworks** (SPEC §4.5). | Respects `prefers-reduced-motion` (instant reveal). |
| **Repeat Accepted Submission (0 XP)** | Same `VerdictBanner` (`ok`) + `Toast` (`"Đúng rồi! 10/10 điểm"`). | Calm, unobtrusive. |
| **Draft Auto-Saved** | Workspace statusbar indicator shifts `Chưa lưu nháp` (`--warn` dot) → `Đang lưu nháp...` (`--link` dot) → `Đã lưu nháp` (`--ok` dot). | Zero toast spam. |
| **Admin Account Created / CSV Imported / Password Changed** | One-time Temp Password Dialog (or CSV auto-download) + `Toast` (`variant="ok"`). Copy button swaps `Copy` icon → `Check` (`--ok`) + `"Đã sao chép"`. | Instant feedback. |

---

## 5. Keyboard Focus & Reduced-Motion Verification Checklist (for Codex T2–T4 & QA T5)

1. **Tab order:** Every page is 100% operable via keyboard (`Tab`, `Shift+Tab`, `Enter`, `Space`, `Esc`, arrow keys in Tabs/Dropdowns/SplitPane).
2. **Visible focus:** Zero `outline: none` without a replacement `:focus-visible` ring (`2px solid var(--focus-ring)`).
3. **Skip link (recommended in `AppShell`):** First focusable element `.skip-link` (`Chuyển tới nội dung chính`) visually hidden until `:focus-visible`, jumping to `<main id="main-content">`.
4. **Reduced motion:** Enabling `prefers-reduced-motion: reduce` disables all transitions, dialog/toast entrance animations, and skeleton shimmers while retaining functional state updates.
5. **Color-independent status:** Every verdict, difficulty, and problem status pairs color with text or distinct icon shape.
