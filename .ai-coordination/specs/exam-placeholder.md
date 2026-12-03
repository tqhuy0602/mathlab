# Spec: Exam Placeholder Page (`/exam`)

- **Route:** `/exam` (placeholder, wrapped in `AppShell`).
- **Scope:** Strictly placeholder — NO exam engine, NO start-exam flow, NO fake interactive exam list, NO new routes. Elevates the generic empty state into an informative "Engineering Notebook" specification card describing the upcoming exam structure (`docs/SPEC.md` §5.6: 4 questions × 2.5 pts, 60 min, free practice + weekly contest) with a single clear CTA back to `/problems`.

---

## 1. Layout Grid per Breakpoint

| Breakpoint | Container | Card Anatomy |
|---|---|---|
| **≥ 1280px (`xl`)** | Centered within `1200px` main container (`max-width: 880px`). | 2-column horizontal specification card (`grid-template-columns: minmax(0, 1fr) 300px`, `border: 1px solid var(--border)`). Left: status eyebrow, title, description, 4-point specification ledger, primary CTA. Right: `.surface-grid` visual specimen pane housing `exam-clock.svg` (`180×180px`). |
| **1024–1279px (`lg`)** | Same 2-column card (`max-width: 880px`, right pane `260px`). | Same. |
| **768–1023px (`md`)** | Single-column card (`max-width: 640px`). | Specimen banner (`.surface-grid`, `padding: 24px`) with `exam-clock.svg` (`132×132px`) stacked above text & specification ledger. |
| **< 768px (`sm`, 390px)** | Full-width card (`100%`). | Compact specimen banner (`padding: 20px`) with `exam-clock.svg` (`112×112px`) on top; 2×2 spec ledger below; full-width primary CTA `Về ngân hàng bài`. |

---

## 2. ASCII Wireframes

### Desktop (`≥ 1024px`)
```text
┌─ Thi thử ───────────────────────────────────────────────────────────────────────────────┐
│  Mô phỏng đề thi cuối kỳ 4 câu × 2.5 điểm trong 60 phút.                                │
├──────────────────────────────────────────────────────────────┬──────────────────────────┤
│  [Sắp ra mắt]                                                │ [surface-grid]           │
│                                                              │                          │
│  Phòng thi mô phỏng đang được hoàn thiện                     │        ╭───────╮         │
│  Tính năng thi thử tự do và thi thử tuần theo đúng cấu trúc  │      ╭─┤ 12  │─╮       │
│  đề cuối kỳ sẽ sớm mở. Trong lúc chờ đợi, hãy luyện tập      │      │ │  └─ │ │       │
│  trước các dạng bài trọng tâm trong Ngân hàng bài.           │      ╰─┤ 60' ├─╯       │
│                                                              │        ╰───────╯         │
│  CẤU TRÚC ĐỀ THI DỰ KIẾN                                     │     exam-clock.svg       │
│  ──────────────────────────────────────────────────────────  │                          │
│  Số câu hỏi          4 câu × 2.5 điểm (tổng 10 điểm)         │                          │
│  Thời gian           60 phút · đồng hồ theo giờ máy chủ      │                          │
│  Chế độ              Thi thử tự do & Thi thử tuần            │                          │
│  Chấm điểm           Tự lưu tự động · chấm tiêu chí chi tiết │                          │
│                                                              │                          │
│  [ Về ngân hàng bài → ]                                      │                          │
└──────────────────────────────────────────────────────────────┴──────────────────────────┘
```

---

## 3. Component Mapping & Assets

- **Components:** `AppShell`, `Card` (split specification panel), `Badge` (`badge-brand` `"Sắp ra mắt"`), `Button` (`variant="primary"`, `Về ngân hàng bài` → `navigate('/problems')`, trailing `ArrowRight` `15px`).
- **Assets:**
  - `apps/web/src/assets/illustrations/exam-clock.svg` — geometric 60-minute dial & 4-quadrant (4 × 2.5 pt) mathematical timer line art (`currentColor` + `var(--brand)` 60-min arc accent, `aria-hidden="true"`).
- **Copy:**
  - Page H1: `Thi thử`
  - Page subtitle: `Mô phỏng đề thi cuối kỳ 4 câu × 2.5 điểm trong 60 phút.`
  - Status badge: `Sắp ra mắt`
  - Card H2: `Phòng thi mô phỏng đang được hoàn thiện`
  - Card body: `Tính năng thi thử tự do và thi thử tuần đang được hoàn thiện. Trong lúc chờ đợi, bạn có thể luyện tập trong Ngân hàng bài.`
  - Specification ledger (non-interactive `dl` definition list, hairline borders):
    - `Số câu hỏi` — `4 câu × 2.5 điểm (thang 10)`
    - `Thời gian` — `60 phút · đồng hồ theo máy chủ`
    - `Chế độ` — `Thi thử tự do và Thi thử tuần`
    - `Lưu bài` — `Tự động lưu nháp khi chuyển câu`
  - CTA: `Về ngân hàng bài`
