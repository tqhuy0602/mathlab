# MATLAB Lab — Đặc tả thiết kế (Design Spec) v2

> Nền tảng luyện MATLAB ôn thi cuối kỳ theo phong cách LeetCode: ngân hàng bài, chấm tự động, bài của ngày, lộ trình, thi thử có xếp hạng, hồ sơ thống kê.
> Tài liệu này mô tả **sản phẩm, giao diện, hành vi và kiến trúc** đủ chi tiết để code theo. Phiên bản: 03/12/2026. Mô hình tài khoản: đóng, do quản trị viên cấp.

---

## Mục lục

1. [Tầm nhìn và nguyên tắc](#1-tầm-nhìn-và-nguyên-tắc)
2. [Học gì từ LeetCode, làm khác ở đâu](#2-học-gì-từ-leetcode-làm-khác-ở-đâu)
3. [Sơ đồ trang và route](#3-sơ-đồ-trang-và-route)
4. [Hệ thống thiết kế](#4-hệ-thống-thiết-kế)
5. [Đặc tả từng trang](#5-đặc-tả-từng-trang)
6. [Chấm bài và kết quả](#6-chấm-bài-và-kết-quả)
7. [Cơ chế động lực: XP, level, chuỗi ngày, huy hiệu](#7-cơ-chế-động-lực)
8. [Kiến trúc kỹ thuật](#8-kiến-trúc-kỹ-thuật)
9. [Mô hình dữ liệu](#9-mô-hình-dữ-liệu)
10. [API](#10-api)
11. [Yêu cầu phi chức năng](#11-yêu-cầu-phi-chức-năng)
12. [Phím tắt](#12-phím-tắt)
13. [Giọng văn và microcopy](#13-giọng-văn-và-microcopy)
14. [Danh sách công việc và tiêu chí nghiệm thu](#14-danh-sách-công-việc-và-tiêu-chí-nghiệm-thu)

---

## 1. Tầm nhìn và nguyên tắc

**Một câu:** sinh viên mở web, biết ngay hôm nay cần luyện gì, viết code MATLAB ngay trên trình duyệt, được chấm và chỉ lỗi bằng tiếng Việt trong vòng 2 giây.

**Người dùng chính**

| Vai trò | Nhu cầu | Thành công là |
|---|---|---|
| Sinh viên ôn thi | Luyện đúng dạng đề, biết mình yếu chỗ nào | Thi thử đạt ≥ 8/10 trước ngày thi |
| Sinh viên mới học | Làm quen cú pháp, không sợ lỗi | Giải 10 bài Dễ đầu tiên không cần lời giải |
| Trợ giảng / giảng viên | Thêm bài, xem lớp yếu ở đâu | Thêm 1 bài mới trong < 10 phút |
| Quản trị viên (chủ web) | Cấp và quản lý tài khoản, toàn quyền nội dung | Cấp tài khoản cho cả lớp trong < 5 phút |

**Mô hình tài khoản: đóng.** Không có đăng ký tự do. Mọi tài khoản do quản trị viên cấp (từng người hoặc nhập danh sách CSV). Người chưa có tài khoản chỉ thấy trang đăng nhập.

**Nguyên tắc thiết kế**

1. **Công cụ là nhân vật chính.** Editor, console, figure chiếm phần lớn màn hình. Không banner, không ảnh minh họa trang trí.
2. **Phản hồi nhanh và cụ thể.** Mỗi lần sai phải chỉ ra *sai ở đâu, vì sao, sửa thế nào*, bằng tiếng Việt.
3. **Không thưởng cho gian lận.** Đáp án, test ẩn, điểm số do server quyết định.
4. **Bám sát đề thật.** Mọi bài có nguồn (đề năm nào, slide nào); thi thử theo đúng cấu trúc 4 câu × 2.5 điểm.
5. **Tôn trọng thời gian.** Mọi thao tác chính trong ≤ 2 cú nhấp hoặc 1 phím tắt.

---

## 2. Học gì từ LeetCode, làm khác ở đâu

| LeetCode | MATLAB Lab | Ghi chú |
|---|---|---|
| Problemset (bảng bài + lọc) | **Ngân hàng bài** | Lọc theo chủ đề, độ khó, nguồn đề, trạng thái |
| Daily Question | **Bài của ngày** | Mỗi ngày 1 bài, +5 XP thưởng, giữ chuỗi ngày |
| Study Plan | **Lộ trình** | "Cấp tốc 7 ngày", "Nắm chắc 7 chủ đề", "Chuyên đề symbolic" |
| Contest + rating | **Thi thử tuần** + **Thi thử tự do** | Thi tuần: cả lớp chung đề, có bảng xếp hạng |
| Verdict (Accepted, WA, TLE…) | **Kết quả chấm tiếng Việt** + **điểm từng phần** | Đề thật chấm theo ý, nên có điểm lẻ |
| Runtime beats x% | **Tỉ lệ đúng của lớp** | Tốc độ chạy không có ý nghĩa với bài MATLAB nhập môn |
| Editorial | **Lời giải chính thức** | Có giải thích từng dòng, lỗi hay gặp |
| Solutions cộng đồng | **Lời giải của bạn học** | Chỉ mở khi đã giải đúng bài đó |
| Company tags | **Nguồn đề** | "Đề 1 · 2020–2021", "Slide chương 4"… |
| Lists / Favorites | **Danh sách của tôi** | Mặc định có "Ôn trước thi" |
| Notes | **Ghi chú cá nhân** theo bài | Markdown ngắn |
| Profile heatmap, badges | **Hồ sơ** | Thêm: bản đồ thành thạo 7 chủ đề, lỗi hay mắc |
| Testcase panel | **Dữ liệu input** | Cho bài có `input()` |
| — | **Command Window, Figure, Workspace** | Thứ LeetCode không có: giống MATLAB thật |
| — | **Gợi ý 3 nấc có giá** | Ý tưởng → hàm nên dùng → khung code |
| — | **Hàng đợi ôn lại** | Bài từng sai quay lại sau 1, 3, 7, 14 ngày |

**Không làm:** gói trả phí, rating Elo phức tạp, thảo luận tự do (dễ thành chỗ chép đáp án).

---

## 3. Sơ đồ trang và route

```
/                         Trang chủ (dashboard)
/problems                 Ngân hàng bài
/problems/:slug           Không gian làm bài
/problems/:slug/submissions/:id   Chi tiết một lần nộp
/daily                    Chuyển hướng tới bài của ngày
/plans                    Danh sách lộ trình
/plans/:slug              Một lộ trình
/exam                     Sảnh thi thử (tự do + thi tuần)
/exam/:id                 Phòng thi
/exam/:id/result          Kết quả thi
/contests/:id/ranking     Bảng xếp hạng thi tuần
/cheatsheet               Sổ tay hàm
/u/:username              Hồ sơ công khai
/me/stats                 Thống kê cá nhân chi tiết
/me/lists                 Danh sách của tôi
/me/settings              Cài đặt (giao diện, editor, ngày thi, quyền riêng tư)
/login                    Đăng nhập (trang duy nhất xem được khi chưa đăng nhập)
/first-login              Đổi mật khẩu lần đầu
/admin                    Quản trị
/admin/users              Cấp và quản lý tài khoản
/admin/problems/:slug     Soạn bài
```

Mọi route trừ `/login` đều cần đăng nhập; chưa đăng nhập thì chuyển về `/login?next=…`.

**Thanh điều hướng chính (desktop):** Logo · Luyện tập · Lộ trình · Thi thử · Sổ tay hàm | Tìm kiếm (Ctrl K) | Bài của ngày · Chuỗi ngày · XP · Avatar.
**Mobile:** thanh trên chỉ có Logo, Tìm kiếm, Avatar; điều hướng chính chuyển xuống tab bar 4 mục (Trang chủ, Luyện tập, Thi thử, Hồ sơ).

---

## 4. Hệ thống thiết kế

### 4.1 Bản sắc

- **Tính cách:** tập trung, kỹ thuật, khích lệ. Giống một phòng lab gọn gàng chứ không giống game.
- **Màu chủ đạo:** cam MATLAB làm điểm nhấn hành động (Nộp bài, XP), xanh dương cho liên kết và trạng thái chọn.
- **Chế độ mặc định:** theo hệ thống; có nút chuyển Sáng / Tối / Theo hệ thống. Không gian làm bài mặc định Tối.

### 4.2 Màu (design tokens)

| Token | Sáng | Tối | Dùng cho |
|---|---|---|---|
| `--bg` | `#F6F7F9` | `#0E1116` | Nền trang |
| `--surface-1` | `#FFFFFF` | `#151922` | Panel, thẻ |
| `--surface-2` | `#F0F2F5` | `#1C212B` | Hover, input, header bảng |
| `--surface-3` | `#E6E9EE` | `#242A36` | Nút phụ, chip |
| `--border` | `#E1E5EB` | `#2B3240` | Viền, đường chia |
| `--text-1` | `#141A23` | `#E7EAF0` | Chữ chính |
| `--text-2` | `#586374` | `#A3ACBA` | Chữ phụ (đạt ≥ 4.5:1 trên surface-1) |
| `--text-3` | `#8A94A3` | `#737D8C` | Chỉ cho chữ vô hiệu hóa / placeholder |
| `--brand` | `#D9600F` | `#FF8A3D` | Nút Nộp bài, XP, điểm nhấn |
| `--brand-soft` | `#FFF1E6` | `#2D1D10` | Nền nhấn nhẹ |
| `--link` | `#0B63B6` | `#5AA9EF` | Liên kết, tab đang chọn |
| `--link-soft` | `#E6F0FB` | `#14283C` | Nền mục đang chọn |
| `--ok` | `#11806A` | `#3CC7A4` | Đúng, đã giải |
| `--warn` | `#B26B00` | `#F5B544` | Sai một phần, đang làm |
| `--bad` | `#C2332B` | `#FF6B5E` | Sai, lỗi |
| `--easy` | `#0E8F7E` | `#2EC4A6` | Nhãn Dễ |
| `--medium` | `#B97A0B` | `#F5B544` | Nhãn Vừa |
| `--hard` | `#C8372D` | `#FF6B5E` | Nhãn Khó |

Màu code (editor): keyword `#7FB2FF`, chuỗi `#E39AF2`, comment `#6FBF7D` nghiêng, số `#F2A65A`, hàm builtin `#62D0E8` (bản tối); bản sáng giữ như web hiện tại.

Quy tắc: chữ ≥ 4.5:1; trạng thái không chỉ phân biệt bằng màu (luôn kèm icon hoặc chữ); nhãn độ khó là chữ "Dễ / Vừa / Khó", không chỉ là chấm màu.

### 4.3 Chữ

- **Giao diện:** Be Vietnam Pro (hiển thị dấu tiếng Việt rất tốt), dự phòng `system-ui`.
- **Code, số liệu, đồng hồ:** JetBrains Mono, bật `font-variant-numeric: tabular-nums` cho số.

| Cấp | Cỡ / dòng | Đậm | Dùng |
|---|---|---|---|
| Display | 32 / 40 | 700 | Tiêu đề trang chủ, điểm thi |
| H1 | 24 / 32 | 700 | Tên bài |
| H2 | 18 / 26 | 600 | Tiêu đề khối |
| Body | 15 / 24 | 400 | Đề bài, nội dung |
| Small | 13 / 20 | 400–500 | Bảng, nhãn, tab |
| Micro | 12 / 16 | 600 | Badge, chip |
| Code | 13.5 / 21 | 400 | Editor, console |

### 4.4 Khoảng cách, bo góc, đổ bóng

- Lưới 4 px: 4, 8, 12, 16, 20, 24, 32, 40, 56.
- Bo góc: 6 (input, nút nhỏ), 10 (thẻ, panel), 14 (dialog), 999 (chip, badge).
- Đổ bóng: chỉ 2 mức. `--shadow-1` cho dropdown/popover, `--shadow-2` cho dialog. Panel dùng viền, không dùng bóng.
- Chiều rộng nội dung tối đa trang đọc: 1200 px. Không gian làm bài: toàn màn hình.

### 4.5 Icon và chuyển động

- Icon: **Lucide**, nét 1.75, cỡ 16/18/20. Không dùng emoji trong giao diện.
- Chuyển động: 120 ms (hover), 200 ms (mở panel), 320 ms (dialog); `ease-out`. Tôn trọng `prefers-reduced-motion`.
- Khoảnh khắc ăn mừng duy nhất: khi giải đúng lần đầu, số "+20 XP" bật lên và thanh tiến độ chủ đề chạy tới giá trị mới. Không pháo hoa toàn màn hình.

### 4.6 Thư viện component

Dựng trên Radix UI (headless) để có ARIA và quản lý focus chuẩn.

| Component | Biến thể / trạng thái |
|---|---|
| Button | primary (brand), secondary, ghost, danger · sm/md · loading, disabled · có icon |
| IconButton | bắt buộc `aria-label` + tooltip |
| Chip / Tag | lọc (bật/tắt), độ khó, chủ đề, nguồn đề |
| DifficultyBadge | Dễ / Vừa / Khó |
| StatusIcon | Chưa làm (trống), Đang làm (nửa vòng, màu warn), Đã giải (dấu tích, màu ok) |
| Tabs | gạch chân, có số đếm |
| SplitPane | kéo giãn, nhớ tỉ lệ, double-click để về mặc định |
| DataTable | sắp xếp cột, hàng có hover, phân trang hoặc cuộn ảo |
| ProgressRing | tròn, dùng cho Dễ/Vừa/Khó ở hồ sơ |
| ProgressBar | ngang, dùng cho chủ đề |
| Heatmap | 53 tuần × 7 ngày |
| Dialog, Popover, Tooltip, Toast, DropdownMenu, CommandPalette | chuẩn Radix |
| CodeEditor | CodeMirror 6 + chế độ MATLAB |
| Console | đơn sắc, cuộn, có dấu `>>` |
| FigureView | canvas, có nút tải PNG, phóng to |
| VerdictBanner | Đúng / Sai một phần / Sai / Lỗi |
| CheckList | danh sách tiêu chí chấm, mở rộng xem chi tiết |
| Skeleton | cho mọi khối tải dữ liệu |
| EmptyState | icon nét + 1 câu + 1 hành động |

---

## 5. Đặc tả từng trang

Mỗi trang ghi: **mục đích → bố cục → thành phần → trạng thái → tương tác → responsive.**

### 5.1 Trang chủ `/`

**Mục đích:** trả lời "Hôm nay tôi nên làm gì?" trong 5 giây.

```
┌──────────────────────────── Thanh điều hướng ────────────────────────────┐
├──────────────────────────────────────────────┬───────────────────────────┤
│ Chào Huy · Còn 12 ngày tới kỳ thi            │  Bài của ngày             │
│ ┌──────────────┐ ┌──────────────┐ ┌────────┐ │  [Vừa] Hàm Euclid  Làm ▸  │
│ │ Tiếp tục bài │ │ Mục tiêu hôm │ │ Ôn lại │ ├───────────────────────────┤
│ │ đang làm     │ │ nay 2/3 bài  │ │ 3 bài  │ │  Lịch luyện tập (tháng)   │
│ └──────────────┘ └──────────────┘ └────────┘ │  ▫▫▪▪▫▪▪ ...              │
│ Thành thạo theo chủ đề                       ├───────────────────────────┤
│ Vòng lặp ███████░░ 72%   Vẽ 3D ███░░░ 30% …  │  Thi thử tuần             │
│ Gợi ý tiếp theo: 3 bài ở chủ đề yếu nhất     │  CN 20:00 · Đăng ký ▸     │
└──────────────────────────────────────────────┴───────────────────────────┘
```

**Thành phần**
- Lời chào + đếm ngược ngày thi (người dùng tự đặt ở Cài đặt; chưa đặt thì hiện nút "Đặt ngày thi").
- 3 thẻ hành động: *Tiếp tục* (bài nháp gần nhất), *Mục tiêu hôm nay* (mặc định 3 bài, chỉnh được), *Ôn lại* (số bài đến hạn trong hàng đợi).
- Thanh thành thạo 7 chủ đề, bấm vào → Ngân hàng bài đã lọc chủ đề đó.
- "Gợi ý tiếp theo": 3 bài chưa giải ở chủ đề có điểm thành thạo thấp nhất, độ khó vừa sức.
- Cột phải: Bài của ngày, lịch tháng (ô đậm = ngày có bài đúng), thẻ Thi thử tuần.

**Trạng thái**
- *Người mới (0 bài):* thay 3 thẻ bằng khối "Bắt đầu trong 60 giây": tour 4 bước + bài xếp lớp 5 câu → đề xuất lộ trình.

**Responsive:** < 1024 px cột phải xuống dưới; < 640 px các thẻ xếp dọc.

### 5.2 Ngân hàng bài `/problems`

**Mục đích:** tìm đúng bài cần luyện, nhanh như bảng bài của LeetCode.

```
┌ Lộ trình nổi bật (3 thẻ cuộn ngang) ─────────────────────────────────────┐
├──────────────────────────────────────────────────────────┬───────────────┤
│ [Tất cả 79] [Cơ bản] [Vòng lặp] [Ma trận] [Hàm] [Vẽ 2D]… │ Tiến độ       │
│ Tìm bài…  | Độ khó ▾ | Trạng thái ▾ | Nguồn đề ▾ | ⤨ Ngẫu nhiên │ ◯ 34/79  │
├────┬──────────────────────────────┬──────────┬────────┬──────┤ Dễ 20/30     │
│ TT │ Tên bài                      │ Nguồn    │ Tỉ lệ  │ Độ khó│ Vừa 12/35   │
├────┼──────────────────────────────┼──────────┼────────┼──────┤ Khó 2/14     │
│ ✓  │ 1. Tổng các số chẵn          │ Đề 1·2020│ 82.4%  │ Dễ   │               │
│ ◐  │ 14. Hàm Euclid tìm ƯCLN      │ Đề 3·2021│ 61.0%  │ Vừa  │ Danh sách     │
│    │ 52. Diện tích bằng integral2 │ Đề 2024  │ 38.7%  │ Khó  │ của tôi       │
└────┴──────────────────────────────┴──────────┴────────┴──────┴───────────────┘
```

**Bảng bài — các cột**

| Cột | Nội dung | Sắp xếp |
|---|---|---|
| Trạng thái | Icon: trống / đang làm / đã giải | Có |
| Tên bài | `số. tiêu đề`, hover hiện 2 dòng đầu đề bài | Theo số |
| Chủ đề | Chip nhỏ (ẩn ở < 1024 px) | Có |
| Nguồn | "Đề 1 · 2020–2021", "Slide ch.4" | Có |
| Tỉ lệ đúng | % lượt nộp đầu tiên đúng của cả hệ thống | Có |
| Độ khó | Dễ / Vừa / Khó | Có |
| Đánh dấu | Icon bookmark (hiện khi hover) | — |

**Lọc:** chip chủ đề (chọn nhiều), dropdown Độ khó, Trạng thái (Chưa làm / Đang làm / Đã giải / Từng xem lời giải), Nguồn đề. Bộ lọc ghi vào URL (`?topic=loop,func&level=2`) để chia sẻ được. Nút **Ngẫu nhiên** chọn 1 bài chưa giải trong bộ lọc hiện tại.

**Tìm kiếm:** theo tiêu đề, số bài, tên hàm MATLAB trong lời giải (vd. gõ `integral2` ra các bài dùng hàm này). Không tìm trong HTML.

**Cột phải:** vòng tiến độ tổng + 3 dòng Dễ/Vừa/Khó, danh sách "Của tôi", thẻ "Bạn yếu nhất ở: Vẽ 3D".

**Trạng thái:** đang tải → skeleton 10 hàng; không có kết quả → "Không có bài nào khớp. Xóa bộ lọc" (nút).

**Responsive:** < 768 px bảng thành danh sách thẻ (tên, độ khó, trạng thái); bộ lọc vào bottom sheet.

### 5.3 Không gian làm bài `/problems/:slug` — màn hình quan trọng nhất

```
┌ Logo ‹ Danh sách ▸ ‹ › ⤨ │       ▶ Chạy   ⬆ Nộp bài       │ ⏱ 12:30  ⚡420  ◯ ┐
├──────────────────────────────┬───────────────────────────────────────────────┤
│ Đề bài │ Lời giải │ Bài nộp │ │ main.m          MATLAB ▾   ⟲ Làm lại  ⤢       │
│ Ghi chú                       │  1  % Tính tổng các số chẵn                  │
│                               │  2  S = 0;                                    │
│ 1. Tổng các số chẵn           │  3  for k = 2:2:98                            │
│ [Dễ] [Vòng lặp] Đề 1·2020–21  │  4      S = S + k;                            │
│ ♡ Đánh dấu  ⤴ Chia sẻ         │  5  end                                       │
│                               │                                               │
│ Viết chương trình tính        ├═══════════════════ (kéo) ═════════════════════┤
│ S = 2 + 4 + … + 98 bằng for.  │ Kết quả chấm │ Command Window │ Figure │ Workspace │ Input
│                               │ ✓ Đúng · 10/10 điểm · +10 XP                  │
│ ▸ Kết quả mong đợi            │  ✓ Có biến S                       2/2        │
│ ▸ Gợi ý 1 · Ý tưởng  (−20% XP)│  ✓ S = 2450                        5/5        │
│ ▸ Gợi ý 2 · Hàm nên dùng      │  ✓ Dùng vòng lặp for               3/3        │
│ ▸ Gợi ý 3 · Khung code        │ Bài tiếp theo ▸   So với lời giải mẫu         │
└──────────────────────────────┴───────────────────────────────────────────────┘
│ Đã lưu nháp · Dòng 4, Cột 13 · Engine 2.1 · Chạy 12 ms                        │
```

**Thanh trên (cao 48 px)**
- Trái: logo, "Danh sách" (mở ngăn kéo danh sách bài bên trái, giữ bộ lọc hiện tại), mũi tên bài trước/sau, nút ngẫu nhiên.
- Giữa: **Chạy** (secondary, Ctrl Enter) và **Nộp bài** (primary cam, Ctrl Shift Enter). Khi đang chạy, nút Chạy thành **Dừng** (Esc).
- Phải: đồng hồ bấm giờ tùy chọn (bật/tắt, giống LeetCode), XP, avatar.

**Panel trái — tabs**
- *Đề bài:* tiêu đề, badge, nguồn, nút đánh dấu; đề viết Markdown + KaTeX; khối "Kết quả mong đợi" thu gọn được; 3 nấc gợi ý dạng accordion, mỗi nấc ghi rõ giá (−20% XP), nấc sau khóa đến khi mở nấc trước; dưới cùng: chủ đề liên quan, bài tương tự.
- *Lời giải:* khóa, nút "Xem lời giải (bài này sẽ không được cộng XP)" + hộp xác nhận. Mở rồi thì: code có chú thích, giải thích từng bước, mục "Lỗi hay gặp" lấy từ thống kê thật.
- *Bài nộp:* danh sách lần nộp (thời gian, kết quả, điểm), bấm để xem code và chi tiết, nút "So sánh với lần trước" (diff).
- *Ghi chú:* ô Markdown cá nhân, tự lưu.

**Panel phải trên — Editor (CodeMirror 6)**
- Tab file `main.m`; bài viết hàm có thêm tab file hàm (vd. `ucln.m`), giống MATLAB thật.
- Tô màu cú pháp, số dòng, khớp ngoặc, tự thụt lề, tự thêm `end` khi gõ `for … ⏎`.
- Gợi ý hàm (autocomplete) từ ~200 builtin: tên, chữ ký, 1 dòng mô tả, ví dụ. Hover tên hàm hiện tài liệu ngắn.
- Lỗi cú pháp: gạch đỏ dưới đúng vị trí, hover hiện câu lỗi + gợi ý sửa tiếng Việt.
- Menu "…": Định dạng code, Khôi phục code ban đầu (có xác nhận), Cỡ chữ, Phím tắt.

**Panel phải dưới — Console (kéo giãn được, thu gọn được)**

| Tab | Nội dung |
|---|---|
| Kết quả chấm | Verdict + điểm + danh sách tiêu chí (mục 6) |
| Command Window | Output giống MATLAB (`S =`, ma trận căn cột); dòng `>>` cuối cùng **gõ lệnh được** sau khi chạy xong |
| Figure | Các figure đã vẽ; nút tải PNG, phóng to; khi sai hình: nút "Chồng hình mẫu" |
| Workspace | Bảng biến: Tên · Kích thước · Kiểu · Giá trị (rút gọn), bấm để xem đầy đủ |
| Input | Chỉ hiện khi code có `input()`: ô nhập từng giá trị, nút "Thêm bộ dữ liệu", giống tab Testcase của LeetCode |

Sau **Chạy**: tự mở Figure nếu có hình, ngược lại mở Command Window. Sau **Nộp**: luôn mở Kết quả chấm.

**Thanh trạng thái dưới (cao 24 px):** trạng thái lưu nháp, vị trí con trỏ, phiên bản engine, thời gian chạy.

**Chế độ tập trung (phím F11 hoặc nút ⤢):** ẩn thanh trên và panel trái, chỉ còn editor + console.

**Responsive**
- 1024–1279 px: panel trái 40%, phải 60%.
- 768–1023 px: tab chuyển đổi giữa "Đề bài" và "Code" ở thanh trên.
- < 768 px: 3 tab (Đề · Code · Kết quả); editor có thanh phím phụ `; ( ) [ ] . * ^ ' : = %` phía trên bàn phím.

### 5.4 Chi tiết lần nộp `/problems/:slug/submissions/:id`

- Verdict, điểm, thời gian nộp, thời gian chạy, phiên bản engine.
- Code đã nộp (chỉ đọc) + nút "Mở trong editor".
- Bảng tiêu chí đầy đủ, kèm "Mong đợi / Của bạn" cho tiêu chí sai.
- "Bạn làm tốt hơn x% lần nộp đầu tiên của lớp ở bài này" (chỉ khi đúng).

### 5.5 Lộ trình `/plans` và `/plans/:slug`

- Thẻ lộ trình: tên, mô tả 1 câu, số bài, thời lượng ước tính, tiến độ.
- Lộ trình mặc định:
  1. **Nắm chắc 7 chủ đề** — theo thứ tự chủ đề 1→7, mỗi chủ đề 5–8 bài từ Dễ lên Khó.
  2. **Cấp tốc 7 ngày trước thi** — mỗi ngày 1 chủ đề trọng tâm + 1 đề thi thử ngày cuối.
  3. **Chuyên đề Vẽ đồ thị** và **Chuyên đề Symbolic** — cho phần hay mất điểm.
- Trang chi tiết: danh sách ngày/chặng, mỗi chặng là các bài; chặng hiện tại được làm nổi; không khóa cứng, chỉ gợi ý thứ tự.

### 5.6 Thi thử

**Sảnh `/exam`**
- Thẻ **Thi thử tự do:** chọn "Đề chuẩn (Dễ + Vừa)" hoặc "Đề thử thách (có câu Khó)"; mô tả cấu trúc 4 câu × 2.5 điểm, 60 phút.
- Thẻ **Thi thử tuần:** lịch (vd. Chủ nhật 20:00–21:00), số người đã đăng ký, nút Đăng ký / Vào phòng (mở trước 10 phút).
- Lịch sử: bảng các lần thi (ngày, loại, điểm, thời gian) + biểu đồ đường điểm theo thời gian.

**Phòng thi `/exam/:id`**

```
┌ Thi thử · Đề chuẩn          ⏱ 47:12 còn lại              Nộp bài thi ▸ ┐
├───────┬──────────────────────────────────────────────────────────────────┤
│ Câu 1 │  (Bố cục như Không gian làm bài, nhưng không có tab Lời giải,    │
│ ✓ 2.5 │   không có gợi ý, không có danh sách bài)                         │
│ Câu 2 │                                                                  │
│ ◐ 1.5 │                                                                  │
│ Câu 3 │                                                                  │
│ ○     │                                                                  │
│ Câu 4 │                                                                  │
│ ○     │                                                                  │
└───────┴──────────────────────────────────────────────────────────────────┘
```

- Cột điều hướng câu: trạng thái + điểm tốt nhất hiện tại của từng câu (nộp nhiều lần, lấy điểm cao nhất).
- Đồng hồ theo giờ server; cảnh báo toast lúc còn 10, 5, 1 phút; hết giờ tự nộp.
- Tự lưu mỗi 5 giây và khi đổi câu; tải lại trang thì vào lại đúng chỗ.
- Thi tuần: nộp sai bị cộng 5 phút phạt vào thời gian (chỉ dùng để xếp hạng khi bằng điểm).

**Kết quả `/exam/:id/result`**
- Điểm lớn (vd. **8.5/10**), thời gian làm, thứ hạng (thi tuần).
- Bảng từng câu: điểm, số lần nộp, thời gian, tiêu chí bị mất điểm.
- Nút: "Xem lại từng câu" (mở lời giải), "Thêm các câu sai vào Ôn lại", "Thi đề khác".

**Bảng xếp hạng `/contests/:id/ranking`:** hạng, tên (hoặc ẩn danh), điểm, thời gian + phạt, điểm từng câu. Người dùng hiện tại được ghim ở cuối nếu ngoài top.

### 5.7 Sổ tay hàm `/cheatsheet`

- Cột trái: nhóm (Toán cơ bản, Ma trận, Vòng lặp & điều kiện, In ấn, Vẽ 2D, Vẽ 3D, Tích phân số, Symbolic).
- Mỗi hàm: chữ ký, mô tả 1 câu, ví dụ chạy được ngay (nút "Thử" mở Scratchpad), lỗi hay gặp, bài tập liên quan.
- **Scratchpad:** một editor + console nhỏ không gắn với bài nào, để thử lệnh tự do.

### 5.8 Hồ sơ `/u/:username` và thống kê `/me/stats`

```
┌ Avatar  Tên  @username  Level 7 ████░ 420/500 XP ──────────────────────────┐
├───────────────────────┬────────────────────────────────────────────────────┤
│ ◯ 34/79 đã giải       │ Heatmap 12 tháng  (số ngày hoạt động · chuỗi dài nhất) │
│ Dễ 20 · Vừa 12 · Khó 2│                                                    │
├───────────────────────┼────────────────────────────────────────────────────┤
│ Huy hiệu (6)          │ Thành thạo 7 chủ đề (biểu đồ radar hoặc 7 thanh)   │
│                       ├────────────────────────────────────────────────────┤
│                       │ Lỗi hay mắc: quên ./ (14) · thiếu xlabel (6) · …   │
│                       ├────────────────────────────────────────────────────┤
│                       │ Bài nộp gần đây                                    │
└───────────────────────┴────────────────────────────────────────────────────┘
```

- Hồ sơ chỉ người đã đăng nhập xem được, và chỉ hiện những gì người dùng cho phép (mặc định: số bài, heatmap, huy hiệu; ẩn tên thật).
- `/me/stats` thêm: thời gian trung bình mỗi bài theo độ khó, tỉ lệ dùng gợi ý, điểm thi thử theo thời gian.

### 5.9 Đăng nhập `/login` và đổi mật khẩu lần đầu `/first-login`

**Nguyên tắc:** tài khoản do quản trị viên cấp. Không có nút "Đăng ký", không đăng nhập bằng Google, không tự khôi phục mật khẩu qua email.

```
┌──────────────────────────────────────────┐
│            ◧ MATLAB Lab                  │
│   Luyện MATLAB ôn thi cuối kỳ            │
│                                          │
│   Tên đăng nhập  [ 25125053          ]   │
│   Mật khẩu       [ ••••••••      👁 ]   │
│   [✓] Ghi nhớ đăng nhập 30 ngày          │
│                                          │
│   [        Đăng nhập        ]            │
│                                          │
│   Chưa có tài khoản hoặc quên mật khẩu?  │
│   Liên hệ quản trị viên để được cấp lại. │
└──────────────────────────────────────────┘
```

- Tên đăng nhập: do quản trị viên đặt (gợi ý dùng MSSV). Không phân biệt hoa thường.
- Sai mật khẩu: "Tên đăng nhập hoặc mật khẩu không đúng." (không tiết lộ tài khoản có tồn tại hay không).
- Sai 5 lần liên tiếp: khóa tạm 15 phút, hiện thời gian còn lại.
- Tài khoản bị vô hiệu hóa: "Tài khoản đã bị khóa. Liên hệ quản trị viên."
- **Lần đăng nhập đầu tiên** (hoặc sau khi được cấp lại mật khẩu): bắt buộc sang `/first-login` để đặt mật khẩu mới (≥ 8 ký tự, khác mật khẩu tạm, có đồng hồ đo độ mạnh); sau đó đặt tên hiển thị, ngày thi (bỏ qua được), làm bài xếp lớp (bỏ qua được).
- "Ghi nhớ đăng nhập": phiên 30 ngày; không chọn thì phiên hết khi đóng trình duyệt.
- Trang Cài đặt có mục **Bảo mật**: đổi mật khẩu (cần mật khẩu cũ), xem các phiên đang đăng nhập và đăng xuất từng phiên.

### 5.10 Quản trị `/admin`

**Vai trò:** `admin` (bạn: toàn quyền, kể cả cấp tài khoản và phân quyền), `ta` (trợ giảng: soạn bài, xem thống kê lớp, cấp lại mật khẩu cho sinh viên trong lớp mình), `student`.

**Tài khoản `/admin/users`**

```
┌ Tài khoản (312) ───────────── [Nhập CSV] [+ Cấp tài khoản] ┐
│ Tìm…  | Lớp ▾ | Vai trò ▾ | Trạng thái ▾                    │
├──────────┬──────────────┬────────┬─────────┬──────────┬─────┤
│ Tên ĐN   │ Tên hiển thị │ Lớp    │ Vai trò │ Đăng nhập │  ⋯  │
│ 25125053 │ Huy          │ MTH-01 │ admin   │ 2 phút   │  ⋯  │
│ 25125101 │ —            │ MTH-01 │ student │ Chưa lần nào │ ⋯ │
└──────────┴──────────────┴────────┴─────────┴──────────┴─────┘
```

- **Cấp một tài khoản:** nhập tên đăng nhập, tên hiển thị (tùy chọn), lớp, vai trò, ngày hết hạn (tùy chọn, vd. hết học kỳ). Hệ thống sinh **mật khẩu tạm** 10 ký tự, hiện **một lần duy nhất** với nút Sao chép; người dùng phải đổi khi đăng nhập lần đầu.
- **Nhập CSV:** cột `username, display_name, cohort, role`. Bước xem trước: báo dòng trùng/lỗi, rồi tạo hàng loạt. Kết quả tải về là file CSV `username, temp_password` (chỉ tải được một lần) để phát cho lớp.
- **Thao tác từng tài khoản (menu ⋯):** Cấp lại mật khẩu tạm, Đăng xuất mọi phiên, Khóa / Mở khóa, Đổi lớp, Đổi vai trò (chỉ admin), Xóa (xóa mềm 30 ngày, có xác nhận gõ lại tên đăng nhập).
- **Thao tác hàng loạt:** chọn nhiều dòng → Khóa, Gia hạn, Chuyển lớp, Xuất CSV.
- **Nhật ký quản trị:** mọi thao tác cấp/khóa/đổi quyền được ghi lại (ai, lúc nào, với tài khoản nào).
- Không ai, kể cả admin, xem được mật khẩu của người khác; chỉ có thể cấp lại.

**Danh sách bài:** trạng thái nháp / đã công bố, tỉ lệ đúng, số lượt nộp, tỉ lệ xem lời giải, cờ "bị báo lỗi".
- **Soạn bài:** form bên trái (tiêu đề, chủ đề, độ khó, nguồn, đề Markdown, starter, lời giải, 3 gợi ý, tiêu chí chấm có trọng số, test công khai, test ẩn), xem trước bên phải đúng như sinh viên thấy. Nút "Chạy kiểm tra": lời giải phải đạt 100%, starter phải trượt.
- **Lớp:** số người hoạt động, chủ đề yếu nhất của lớp, top lỗi hay mắc, xuất CSV.
- **Báo lỗi:** hàng đợi báo lỗi đề/engine từ sinh viên.

---

## 6. Chấm bài và kết quả

### 6.1 Loại kết quả (verdict)

| Verdict | Khi nào | Màu |
|---|---|---|
| **Đúng** | Đạt 100% điểm | ok |
| **Sai một phần** | 0 < điểm < 100% | warn |
| **Sai kết quả** | 0 điểm, chạy không lỗi | bad |
| **Chưa đúng yêu cầu** | Kết quả đúng nhưng vi phạm ràng buộc (vd. bắt dùng `for` mà dùng `sum`) | warn |
| **Lỗi cú pháp** | Không parse được | bad |
| **Lỗi khi chạy** | Lỗi lúc thực thi (sai kích thước ma trận, biến chưa định nghĩa…) | bad |
| **Quá thời gian** | Vượt 5 giây hoặc vượt giới hạn bước | bad |
| **Lỗi hệ thống** | Lỗi phía server; không tính lượt nộp | text-2 |

### 6.2 Tiêu chí chấm (check)

Mỗi bài có danh sách tiêu chí, mỗi tiêu chí có trọng số; tổng quy về thang 10.

| Loại tiêu chí | Ví dụ |
|---|---|
| `value` | Biến `S` bằng 2450 (sai số 1e-9) |
| `matrix` | Ma trận `A` đúng kích thước và giá trị |
| `function` | Gọi `ucln(12, 18)` trả về 6; thêm 5 bộ test ẩn và 10 bộ ngẫu nhiên |
| `output` | Command Window in đúng định dạng (bỏ qua khoảng trắng thừa) |
| `figure` | Có 1 figure, 2 đường, đường 1 màu đỏ nét đứt, có `xlabel`, `title`, `legend` |
| `surface` | Có lệnh `surf`/`mesh`, dữ liệu Z đúng tại 20 điểm lấy mẫu |
| `symbolic` | Biểu thức tương đương (so giá trị tại 10 điểm ngẫu nhiên) |
| `ast` | Có vòng `for` thật trong AST; không gọi `factorial`, `sum` |
| `input` | Chạy lại với 3–5 bộ `input()` khác nhau |

**Hiển thị:** mỗi tiêu chí một dòng: icon ✓/✗, tên, điểm đạt/tối đa. Dòng sai mở rộng được: "Mong đợi" / "Của bạn" (bảng hoặc giá trị), câu giải thích, gợi ý sửa, link tới hàm trong Sổ tay. Với hình sai: hình của bạn và hình mẫu đặt cạnh nhau hoặc chồng mờ.

**Thẻ lỗi (error tags)** gắn tự động để thống kê: `dot-operator`, `missing-label`, `wrong-index`, `off-by-one-loop`, `missing-semicolon-output`, `wrong-linestyle`, `meshgrid-missing`, `symbolic-not-declared`…

### 6.3 Quy tắc

- **Chạy** = chạy ở trình duyệt, không tính lượt nộp, không chạm server.
- **Nộp** = chấm ở server với test ẩn; giới hạn 10 lần/phút.
- Điểm bài = điểm cao nhất trong các lần nộp. XP chỉ cộng một lần, khi đạt 100% lần đầu.

---

## 7. Cơ chế động lực

### 7.1 XP

| Sự kiện | XP |
|---|---|
| Giải đúng lần đầu bài Dễ / Vừa / Khó | 10 / 20 / 35 |
| Mỗi nấc gợi ý đã mở | −20% (sàn 40%) |
| Đã xem lời giải trước khi giải | 0 |
| Bài của ngày (giải trong ngày) | +5 |
| Hoàn thành mục tiêu ngày | +5 |
| Giải đúng bài trong hàng đợi Ôn lại | +3 |
| Thi thử tự do | điểm × 2 (vd. 8.5 → 17 XP) |
| Thi thử tuần | điểm × 3 + thưởng top 10% (+10) |

XP lưu dạng **sổ cái** (`xp_events`); tổng là tổng các sự kiện, không lưu một con số sửa được.

### 7.2 Level

Level L cần tổng `25 × L × (L − 1)` XP: L2 = 50, L3 = 150, L5 = 500, L10 = 2.250. Thanh level ở avatar và hồ sơ.

### 7.3 Chuỗi ngày

- Một ngày được tính khi có ≥ 1 lần nộp **Đúng** (bài mới hoặc ôn lại), theo giờ Việt Nam.
- **Đóng băng chuỗi:** cứ 7 ngày liên tiếp được 1 lượt, giữ tối đa 2; tự dùng khi lỡ một ngày.

### 7.4 Huy hiệu (gắn với kỹ năng, không chỉ đếm số)

| Huy hiệu | Điều kiện |
|---|---|
| Khởi động | Giải bài đầu tiên |
| Không cần gợi ý | 10 bài đúng không mở gợi ý |
| Bậc thầy `./` | 20 lần nộp liên tiếp không dính lỗi `dot-operator` |
| Họa sĩ 3D | Giải hết chủ đề Vẽ 3D |
| Symbolic | Giải hết chủ đề Symbolic |
| Bền bỉ | Chuỗi 14 ngày |
| Sẵn sàng thi | 3 lần thi thử liên tiếp ≥ 8 điểm |

### 7.5 Thành thạo chủ đề và Ôn lại

- **Thành thạo** của một chủ đề = tổng trọng số các bài đã giải (Dễ 1, Vừa 2, Khó 3, nhân 0.5 nếu đã xem lời giải) ÷ tổng trọng số của chủ đề.
- **Ôn lại:** bài nộp sai rồi mới đúng, hoặc phải xem lời giải, được đưa vào hàng đợi; đến hạn sau 1, 3, 7, 14 ngày. Làm đúng thì lên nấc, sai thì về nấc 1.

---

## 8. Kiến trúc kỹ thuật

### 8.1 Nguyên tắc

**Chạy ở client, Nộp ở server, một engine dùng chung.** Engine MATLAB (TypeScript) chạy trong Web Worker ở trình duyệt cho nút Chạy, và trong sandbox ở server cho nút Nộp. GNU Octave dùng để đối chiếu độ đúng của engine.

```
Trình duyệt                         Server                          Lưu trữ / đối chiếu
┌──────────────────┐   Nộp/SSE   ┌──────────────────┐            ┌──────────────────┐
│ Web (React)      │ ──────────▶ │ API (Fastify)    │ ─────────▶ │ PostgreSQL       │
│ CodeMirror 6     │ ◀────────── │ auth, rate limit │            │                  │
└────────┬─────────┘             └────────┬─────────┘            └──────────────────┘
         │ Chạy                           │ job                          ▲
┌────────▼─────────┐             ┌────────▼─────────┐  ghi kết quả       │
│ Engine (Worker)  │             │ Redis + BullMQ   │ ───────────────────┘
└──────────────────┘             └────────┬─────────┘
                                 ┌────────▼─────────┐  đối chiếu mỗi đêm ┌───────────────┐
                                 │ Grader (sandbox) │ ◀────────────────▶ │ Octave Docker │
                                 └──────────────────┘                    └───────────────┘
         └──────────── packages/engine: một mã nguồn TypeScript cho cả hai ────────────┘
```

### 8.2 Stack

| Lớp | Công nghệ |
|---|---|
| Monorepo | pnpm workspaces + Turborepo |
| Web | Vite + React 19 + TypeScript, React Router, TanStack Query, Zustand (state editor), Radix UI, CSS Modules hoặc Tailwind với token ở mục 4 |
| Editor | CodeMirror 6 + chế độ MATLAB tự viết (Lezer grammar hoặc StreamLanguage), lint từ engine |
| Toán | KaTeX cho đề bài |
| API | Fastify + Zod + `@fastify/swagger` (OpenAPI sinh từ schema) |
| DB | PostgreSQL 16 + Drizzle ORM + migration |
| Hàng đợi | Redis + BullMQ |
| Grader | Node + `isolated-vm` (5 s, 256 MB, không mạng, không fs) |
| Đối chiếu | GNU Octave + gói `symbolic` trong Docker, chạy job hằng đêm |
| Auth | Tự viết theo mô hình tài khoản đóng: tên đăng nhập + mật khẩu băm **Argon2id**, session lưu DB, cookie `httpOnly` `Secure` `SameSite=Lax`, chống CSRF bằng token; không OAuth, không tự đăng ký |
| Giám sát | Sentry (lỗi), PostHog (hành vi), log JSON có cấu trúc |
| Test | Vitest (engine, API), Playwright (e2e), bộ `t2` (mọi lời giải đạt 100%, mọi starter trượt) |
| Hạ tầng | Web: Cloudflare Pages/Vercel · API + grader + Redis: Docker trên Fly.io/Railway/VPS · DB: Neon/Supabase · CI: GitHub Actions |

### 8.3 Cấu trúc thư mục

```
matlab-lab/
├── apps/
│   ├── web/                 # React app
│   ├── api/                 # Fastify
│   └── grader/              # worker BullMQ
├── packages/
│   ├── engine/              # lexer, parser, evaluator, builtins, symbolic, render model
│   ├── engine-render/       # vẽ figure lên canvas (chỉ chạy ở web)
│   ├── checks/              # thư viện tiêu chí chấm dùng chung
│   ├── schemas/             # Zod schema dùng chung web + api
│   └── ui/                  # design tokens + component
├── content/
│   └── problems/
│       ├── tong-chan.md            # frontmatter + đề + gợi ý + lời giải
│       └── tong-chan.check.ts      # tiêu chí chấm, test ẩn
├── tools/
│   ├── octave-diff/         # chạy lời giải qua engine và Octave, so kết quả
│   └── import-legacy/       # chuyển 79 bài từ problems.js sang content/
└── .github/workflows/
```

### 8.4 Định dạng một bài (`content/problems/<slug>.md`)

```markdown
---
slug: tong-chan
number: 1
title: Tổng các số chẵn
topic: loop
level: 1
source: "Đề 1 · 2020–2021"
tags: [for, tong]
starter: |
  S = 0;
---

## Đề bài
Viết chương trình tính $S = 2 + 4 + \dots + 98$ bằng vòng lặp `for`. Lưu kết quả vào biến `S`.

## Kết quả mong đợi
Biến `S` chứa tổng cần tính.

## Gợi ý 1
...
## Gợi ý 2
...
## Gợi ý 3
...
## Lời giải
...
```

```ts
// tong-chan.check.ts
export default defineChecks([
  check.value('S', { weight: 7 }),           // giá trị mong đợi lấy từ chạy lời giải
  check.ast.uses('for', { weight: 3 }),
  check.ast.notCalls(['sum'], { weight: 0, verdict: 'requirement' }),
]);
```

Giá trị mong đợi được **tính bằng cách chạy lời giải mẫu**, không gõ tay, để tránh lệch.

---

## 9. Mô hình dữ liệu

| Bảng | Trường chính |
|---|---|
| `users` | id, username (unique, lowercase), display_name, avatar_url, role (`student`/`ta`/`admin`), password_hash, must_change_password, status (`active`/`locked`/`deleted`), expires_at, failed_logins, locked_until, created_by, last_login_at, exam_date, privacy jsonb, created_at |
| `sessions` | id (token băm), user_id, created_at, last_seen_at, expires_at, ip, user_agent |
| `admin_audit_log` | id, actor_id, action (`create_user`/`reset_password`/`lock`/`role_change`…), target_user_id, meta jsonb, created_at |
| `cohorts` | id, name, term, owner_id |
| `cohort_members` | cohort_id, user_id |
| `problems` | id, slug, number, topic, level, source, status (`draft`/`published`), current_version_id |
| `problem_versions` | id, problem_id, statement_md, starter, solution, hints jsonb, checks jsonb, public_tests jsonb, **hidden_tests jsonb**, created_by, created_at |
| `submissions` | id, user_id, problem_version_id, code, mode (`practice`/`exam`/`contest`), status (`queued`/`running`/`done`), verdict, score, max_score, results jsonb, error_tags text[], engine_version, duration_ms, created_at |
| `problem_progress` | user_id, problem_id, best_score, solved_at, attempts, hints_used, solution_seen, first_try_correct |
| `drafts` | user_id, problem_id, code, updated_at |
| `notes` | user_id, problem_id, body_md, updated_at |
| `lists`, `list_items` | danh sách của tôi |
| `xp_events` | id, user_id, amount, reason, ref_type, ref_id, created_at |
| `streak_days` | user_id, day (date), source |
| `badges`, `user_badges` | định nghĩa huy hiệu, thời điểm đạt |
| `review_queue` | user_id, problem_id, stage, due_at |
| `daily_problems` | day, problem_id |
| `plans`, `plan_items`, `plan_enrollments` | lộ trình |
| `exam_sessions` | id, user_id, kind (`free`/`contest`), contest_id, seed, problem_ids, started_at, deadline_at, finished_at, score |
| `exam_answers` | session_id, problem_id, best_submission_id, score, wrong_attempts |
| `contests` | id, title, starts_at, ends_at, problem_ids, status |
| `reports` | id, user_id, problem_id, kind (`statement`/`engine`/`checker`), message, code, status |
| `events` | (tùy chọn) sự kiện analytics nội bộ nếu không dùng PostHog |

Chỉ mục quan trọng: `submissions(user_id, created_at desc)`, `submissions(problem_version_id, verdict)`, `problem_progress(user_id)`, `review_queue(user_id, due_at)`.

---

## 10. API

REST, JSON, có OpenAPI. **Mọi endpoint đều cần đăng nhập**, trừ `POST /auth/login`.

| Method & path | Mô tả |
|---|---|
| `POST /auth/login` `{ username, password, remember }` | Đăng nhập; trả `mustChangePassword` |
| `POST /auth/logout` | Đăng xuất phiên hiện tại |
| `POST /auth/change-password` `{ oldPassword, newPassword }` | Đổi mật khẩu (bắt buộc ở lần đầu) |
| `GET /auth/sessions` · `DELETE /auth/sessions/:id` | Xem / thu hồi phiên của tôi |
| `GET /problems?topic&level&status&source&q&sort&page` | Danh sách bài (không có lời giải, test ẩn) |
| `GET /problems/:slug` | Đề, starter, tiêu chí công khai, tiến độ của tôi |
| `POST /problems/:slug/hints/:level` | Mở gợi ý, trả nội dung, ghi lại |
| `POST /problems/:slug/solution` | Mở lời giải, đánh dấu không cộng XP |
| `PUT /problems/:slug/draft` · `GET` | Lưu / lấy nháp |
| `PUT /problems/:slug/note` · `GET` | Ghi chú |
| `POST /submissions` | Nộp bài → `{ id }` |
| `GET /submissions/:id` · `GET /submissions/:id/stream` (SSE) | Kết quả |
| `GET /problems/:slug/submissions` | Lịch sử nộp của tôi |
| `GET /daily` | Bài của ngày |
| `GET /plans` · `GET /plans/:slug` · `POST /plans/:slug/enroll` | Lộ trình |
| `POST /exams` `{ kind, mode }` | Tạo phiên thi tự do |
| `GET /exams/:id` · `POST /exams/:id/finish` | Tiếp tục / nộp bài thi |
| `GET /contests` · `POST /contests/:id/register` · `GET /contests/:id/ranking` | Thi tuần |
| `GET /me` · `PATCH /me` | Thông tin, cài đặt |
| `GET /me/stats` · `GET /me/review` · `GET /me/xp` | Thống kê, ôn lại, XP |
| `GET /users/:username` | Hồ sơ công khai |
| `POST /reports` | Báo lỗi đề/engine |
| `GET /admin/problems/:slug/stats` · `POST /admin/problems` · `PUT /admin/problems/:slug` · `POST /admin/problems/:slug/validate` | Quản trị |
| `GET /admin/cohorts/:id/overview` · `GET /admin/cohorts/:id/export.csv` | Thống kê lớp |
| `GET /admin/users?q&cohort&role&status` | Danh sách tài khoản |
| `POST /admin/users` | Cấp một tài khoản → trả mật khẩu tạm (một lần) |
| `POST /admin/users/import` (CSV) · `POST /admin/users/import/commit` | Xem trước rồi tạo hàng loạt → file CSV mật khẩu tạm |
| `PATCH /admin/users/:id` | Đổi tên hiển thị, lớp, vai trò, hạn dùng, khóa/mở khóa |
| `POST /admin/users/:id/reset-password` | Cấp lại mật khẩu tạm, buộc đổi khi đăng nhập |
| `POST /admin/users/:id/revoke-sessions` | Đăng xuất mọi phiên |
| `DELETE /admin/users/:id` | Xóa mềm |
| `GET /admin/audit-log` | Nhật ký quản trị |

Lỗi trả về dạng `{ error: { code, message } }`, `message` tiếng Việt hiển thị được cho người dùng.

---

## 11. Yêu cầu phi chức năng

**Hiệu năng**
- LCP < 2.0 s trên 4G; JS ban đầu < 250 KB gzip (editor, engine, KaTeX tải lười).
- Nút Chạy: < 300 ms cho bài thường; Nộp: p95 < 2 s từ lúc bấm đến lúc có kết quả.
- Chịu được cả lớp (≈ 300 người) nộp dồn 15 phút trước giờ thi tuần.

**Độ tin cậy của engine**
- Bộ đối chiếu Octave lệch < 1% trên toàn bộ lời giải mẫu và bài làm sai mẫu.
- < 2 lỗi nội bộ engine trên 1.000 lượt chạy (theo Sentry).

**Bảo mật**
- Lời giải và test ẩn không bao giờ gửi xuống client trước khi được phép.
- Sandbox: không mạng, không file system, giới hạn CPU/RAM/thời gian; Octave chạy user không quyền, ổ đĩa chỉ đọc.
- Giới hạn tần suất theo user + IP; CSP chặt; đề Markdown được làm sạch.
- Giờ thi tính theo server; quá hạn + 30 s ân hạn thì từ chối.
- Tài khoản: mật khẩu Argon2id; giới hạn 5 lần sai / 15 phút theo tài khoản và 20 lần / 15 phút theo IP; mật khẩu tạm chỉ hiện một lần và hết hạn sau 7 ngày nếu chưa đổi; đổi mật khẩu thì thu hồi mọi phiên khác; mọi thao tác quản trị ghi nhật ký.
- Tài khoản admin đầu tiên tạo bằng lệnh CLI trên server (`pnpm admin:create`), không có trang khởi tạo công khai.

**Khả năng truy cập:** WCAG 2.2 AA; dùng được hoàn toàn bằng bàn phím; mọi icon-only button có `aria-label`; Lighthouse Accessibility ≥ 95.

**Quyền riêng tư:** chỉ lưu tên đăng nhập, tên hiển thị, dữ liệu học tập; có xuất dữ liệu và xóa tài khoản; hồ sơ công khai do người dùng bật.

**Analytics (PostHog), sự kiện tối thiểu:** `problem_opened`, `code_run`, `submission_created`, `submission_result`, `hint_unlocked`, `solution_revealed`, `exam_started`, `exam_finished`, `daily_completed`, `plan_enrolled`, `report_created`.

---

## 12. Phím tắt

| Phím | Hành động |
|---|---|
| `Ctrl/⌘ K` | Bảng lệnh: tìm bài, tìm hàm, đổi giao diện |
| `Ctrl/⌘ Enter` | Chạy |
| `Ctrl/⌘ Shift Enter` | Nộp bài |
| `Esc` | Dừng chạy / đóng dialog |
| `Ctrl/⌘ /` | Bật/tắt comment |
| `Ctrl/⌘ Shift F` | Định dạng code |
| `Alt ←` / `Alt →` | Bài trước / bài sau |
| `F11` | Chế độ tập trung |
| `Ctrl/⌘ J` | Thu gọn / mở console |
| `?` | Danh sách phím tắt |

---

## 13. Giọng văn và microcopy

- Xưng "bạn", câu ngắn, chủ động, không đổ lỗi. "Chưa đúng" thay vì "Sai rồi".
- Câu lỗi = **chuyện gì xảy ra + vì sao + làm gì**. Ví dụ: "Dòng 4: `x*y` nhân ma trận 1×5 với 1×5 nên không khớp kích thước. Muốn nhân từng phần tử thì dùng `x.*y`."
- Giữ nguyên thuật ngữ MATLAB (`for`, `subplot`, figure, Command Window); không dịch tên hàm.
- Nút luôn là động từ: "Chạy", "Nộp bài", "Xem lời giải", "Thi đề khác".

| Tình huống | Câu |
|---|---|
| Đúng lần đầu | "Đúng rồi! +20 XP" |
| Sai một phần | "Gần được rồi: 7.5/10. Xem 1 tiêu chí chưa đạt bên dưới." |
| Lỗi cú pháp | "Dòng 3: thiếu `end` cho vòng `for` mở ở dòng 1." |
| Quá thời gian | "Code chạy quá 5 giây. Kiểm tra điều kiện dừng của vòng `while`." |
| Trước khi xem lời giải | "Xem lời giải thì bài này không được cộng XP. Thử mở thêm một gợi ý trước nhé?" |
| Danh sách trống | "Không có bài nào khớp bộ lọc. Xóa bộ lọc" |

---

## 14. Danh sách công việc và tiêu chí nghiệm thu

Toàn bộ việc cần làm, gom theo hạng mục (không chia giai đoạn). Thứ tự trong mỗi hạng mục là thứ tự nên làm.

### 14.1 Nền móng và hạ tầng

- [ ] Monorepo pnpm + Turborepo theo cấu trúc mục 8.3.
- [ ] TypeScript strict, ESLint, Prettier, husky chạy lint trước commit.
- [ ] Biến môi trường và secret tách riêng (`.env.example`), không commit secret.
- [ ] Docker Compose cho máy dev: PostgreSQL, Redis, API, grader, Octave.
- [ ] CI GitHub Actions: typecheck → test → `t2` → đối chiếu Octave → Playwright → deploy preview.
- [ ] Deploy production: web, API, grader, Redis, DB; tên miền + HTTPS.
- [ ] Sentry (web + API + grader), PostHog, log JSON có cấu trúc.
- [ ] Sao lưu DB tự động hằng ngày, thử khôi phục được.

### 14.2 Engine MATLAB

- [ ] Tách engine hiện tại thành `packages/engine` (TypeScript), không đổi hành vi.
- [ ] Unit test Vitest cho lexer, parser, evaluator, builtin, symbolic; coverage lexer/parser ≥ 70%.
- [ ] Chạy trong Web Worker: nút Dừng, timeout 10 s, không treo tab.
- [ ] Xuất AST và vị trí lỗi (dòng, cột) cho editor và bộ chấm.
- [ ] Mô hình figure tách khỏi canvas (`packages/engine-render`); figure đổi màu theo giao diện sáng/tối.
- [ ] Command Window gõ lệnh được sau khi chạy (giữ workspace); bảng Workspace liệt kê biến.
- [ ] Công cụ `tools/octave-diff`: chạy mọi lời giải mẫu và bài làm sai mẫu qua engine và Octave, xuất báo cáo lệch.
- [ ] Sửa các chỗ lệch cho tới khi tỉ lệ lệch < 1%.
- [ ] Bổ sung còn thiếu: `contour` thật, số phức cơ bản, struct cơ bản (nếu đề cần).

### 14.3 Nội dung bài tập

- [ ] Định dạng bài `content/problems/*.md` + `*.check.ts` (mục 8.4).
- [ ] `tools/import-legacy`: chuyển 79 bài từ `problems.js` sang định dạng mới.
- [ ] Viết lại bộ chấm theo tiêu chí có trọng số (mục 6.2), kiểm tra cách làm bằng AST thay cho tìm chuỗi.
- [ ] Thêm test ẩn và test ngẫu nhiên cho mọi bài viết hàm hoặc có `input()`.
- [ ] Gắn thẻ lỗi (error tags) cho các tiêu chí.
- [ ] Viết "Lời giải chính thức" có giải thích từng bước cho mọi bài.
- [ ] Tạo 3–4 lộ trình mặc định (mục 5.5) và lịch Bài của ngày.

### 14.4 Tài khoản và phân quyền

- [ ] Bảng `users`, `sessions`, `admin_audit_log`; mật khẩu Argon2id.
- [ ] Lệnh CLI tạo admin đầu tiên (`pnpm admin:create`).
- [ ] Trang `/login`, khóa tạm sau 5 lần sai, giới hạn theo IP.
- [ ] Bắt buộc đổi mật khẩu lần đầu `/first-login`; mật khẩu tạm hết hạn sau 7 ngày.
- [ ] Middleware: mọi route trừ `/login` cần đăng nhập; phân quyền `student` / `ta` / `admin`.
- [ ] Trang `/admin/users`: cấp một tài khoản, nhập CSV có xem trước, tải CSV mật khẩu tạm một lần.
- [ ] Cấp lại mật khẩu, khóa/mở khóa, đổi lớp, đổi vai trò, hạn dùng, xóa mềm, thao tác hàng loạt.
- [ ] Nhật ký quản trị.
- [ ] Mục Bảo mật trong Cài đặt: đổi mật khẩu, xem và thu hồi phiên.

### 14.5 Backend và chấm bài

- [ ] API Fastify + Zod + OpenAPI cho toàn bộ endpoint mục 10.
- [ ] Hàng đợi BullMQ + grader `isolated-vm` (5 s, 256 MB, không mạng).
- [ ] Verdict và điểm từng phần theo mục 6; kết quả trả qua SSE.
- [ ] Giới hạn 10 lần nộp/phút; lời giải và test ẩn không bao giờ ra client trước khi được phép.
- [ ] Đồng bộ nháp, ghi chú, danh sách của tôi giữa các máy.
- [ ] Gợi ý và lời giải mở qua server, ghi lại để tính XP.
- [ ] Thống kê tỉ lệ đúng theo bài (cập nhật định kỳ).
- [ ] Báo lỗi đề/engine (`POST /reports`) và hàng đợi xử lý cho admin.

### 14.6 Giao diện chung

- [ ] Design tokens sáng/tối (mục 4.2–4.4) trong `packages/ui`.
- [ ] Bộ component mục 4.6 trên Radix UI, có trạng thái loading/empty/error.
- [ ] Thanh điều hướng desktop + tab bar mobile; bảng lệnh Ctrl K.
- [ ] Phím tắt mục 12 và trang trợ giúp `?`.
- [ ] Toast, skeleton, empty state theo microcopy mục 13.

### 14.7 Các trang

- [ ] Trang chủ (mục 5.1), gồm onboarding cho người mới và bài xếp lớp.
- [ ] Ngân hàng bài (mục 5.2): bảng, lọc ghi vào URL, tìm kiếm, ngẫu nhiên, danh sách thẻ trên mobile.
- [ ] Không gian làm bài (mục 5.3): split pane, CodeMirror 6 + autocomplete + lint, 5 tab console, chế độ tập trung, bố cục mobile.
- [ ] Chi tiết lần nộp + so sánh hai lần nộp (mục 5.4).
- [ ] Lộ trình (mục 5.5).
- [ ] Thi thử tự do: sảnh, phòng thi theo giờ server, tự lưu, kết quả (mục 5.6).
- [ ] Thi thử tuần: đăng ký, phòng thi chung đề, phạt nộp sai, bảng xếp hạng.
- [ ] Sổ tay hàm + Scratchpad (mục 5.7).
- [ ] Hồ sơ và thống kê: heatmap, vòng Dễ/Vừa/Khó, thành thạo 7 chủ đề, lỗi hay mắc (mục 5.8).
- [ ] Cài đặt: giao diện, editor, ngày thi, quyền riêng tư, bảo mật.
- [ ] Quản trị: tài khoản, soạn bài có xem trước và "Chạy kiểm tra", thống kê lớp, báo lỗi (mục 5.10).
- [ ] Lời giải của bạn học: chỉ mở khi đã giải đúng.

### 14.8 Cơ chế động lực

- [ ] XP sổ cái theo bảng mục 7.1.
- [ ] Level (mục 7.2), chuỗi ngày + đóng băng (mục 7.3).
- [ ] Bài của ngày.
- [ ] Huy hiệu (mục 7.4).
- [ ] Thành thạo chủ đề và hàng đợi Ôn lại 1–3–7–14 ngày (mục 7.5).

### 14.9 Chất lượng và phát hành

- [ ] Playwright e2e cho luồng chính: đăng nhập lần đầu → làm bài → nộp → thi thử → xem hồ sơ; admin cấp tài khoản bằng CSV.
- [ ] Kiểm tra truy cập: dùng được hoàn toàn bằng bàn phím, axe không lỗi nghiêm trọng.
- [ ] Thử tải 300 người nộp trong 15 phút.
- [ ] Chân trang ghi rõ dự án học tập, không liên kết với MathWorks; xin phép dùng đề và slide của giảng viên.
- [ ] Cấp tài khoản cho nhóm dùng thử 5–10 bạn, thu phản hồi, sửa, rồi cấp cho cả lớp.

### 14.10 Tiêu chí nghiệm thu tổng

| Hạng mục | Đạt khi |
|---|---|
| Engine | Lệch Octave < 1%; < 2 lỗi nội bộ / 1.000 lượt chạy; chạy `meshgrid` 1000×1000 không treo tab |
| Nội dung | Mọi lời giải mẫu đạt 10/10, mọi starter trượt; mọi bài có lời giải chính thức |
| Tài khoản | Không thể tự tạo tài khoản; không truy cập được trang nào trừ `/login` khi chưa đăng nhập; mật khẩu tạm buộc đổi ở lần đầu; cấp 300 tài khoản bằng CSV trong < 5 phút |
| Bảo mật | Không tìm thấy lời giải hay test ẩn trong bất kỳ response nào trước khi được phép; F5 hay đổi giờ máy không ảnh hưởng thi thử |
| Hiệu năng | LCP < 2.0 s; p95 chấm < 2 s khi 300 người nộp trong 15 phút; Lighthouse Performance ≥ 90 |
| Trải nghiệm | Lighthouse Accessibility ≥ 95; dùng được trên điện thoại 390 px; trợ giảng thêm và công bố một bài mới trong < 10 phút |

---

*Ghi chú:* "MATLAB" là nhãn hiệu của MathWorks; nên ghi ở chân trang rằng đây là dự án học tập phi lợi nhuận, không liên kết với MathWorks. Đề thi và slide của giảng viên nên được xin phép trước khi công khai rộng.
