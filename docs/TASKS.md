# MVP — phân công và hợp đồng

Đặc tả đầy đủ: `docs/SPEC.md`. MVP này là **lát cắt dọc**: đăng nhập tài khoản đóng → ngân hàng bài → không gian làm bài (Chạy ở trình duyệt, Nộp chấm ở server) → kết quả chấm. Chưa làm: Redis/BullMQ, isolated-vm, Octave, thi thử, lộ trình, huy hiệu, hồ sơ.

Người điều phối (Claude) giữ các file hợp đồng; **không sửa** chúng nếu không được yêu cầu:
`packages/engine/src/types.ts`, `packages/schemas/src/index.ts`, chữ ký trong `packages/checks/src/index.ts`, `docs/TASKS.md`.

Quy tắc chung: TypeScript strict, ESM, không thêm dependency mới (đã cài sẵn; máy chủ build không có mạng). Thông báo cho người dùng bằng tiếng Việt theo mục 13 của spec.

## A. Codex — `packages/engine` + `packages/checks`

**Engine** (mục 8, 14.2): lexer → parser (AST có pos) → evaluator thuần TS, không DOM/Node API.
Phải hỗ trợ tối thiểu: số thực/ma trận (column-major), `:`/range, chỉ số `A(i,j)`, `A(end)`, gán chỉ số tự mở rộng, `end`, toán tử `+ - * / \ ^ .* ./ .^ ' .'`, so sánh, `& | && || ~`, `if/elseif/else`, `for`, `while`, `break`, `continue`, `switch/case/otherwise`, `function` (trong `files` và cuối script), `return`, nargin/nargout, anonymous function `@(x) ...`, chuỗi `'...'` và `"..."`, cell `{}` cơ bản, struct cơ bản, `%` và `%{ %}` comment, `...` nối dòng, `;` chặn in.
In Command Window đúng kiểu MATLAB (`x =\n\n     5\n\n`, ma trận căn cột, `format short` 4 chữ số thập phân, `ans =`).
Builtin (≥ 120): toán cơ bản (abs sqrt exp log log10 sin cos tan asin acos atan atan2 round floor ceil fix mod rem sign factorial nchoosek gcd lcm isprime primes), ma trận (zeros ones eye rand randi randn linspace size length numel sum prod cumsum cumprod max min mean median sort find any all reshape repmat diag inv det rank trace transpose fliplr flipud norm dot cross kron isempty unique), chuỗi/IO (disp fprintf sprintf num2str str2num str2double input strcat upper lower strrep strsplit length), kiểm tra (isnumeric ischar islogical isequal exist class), số học (integral integral2 trapz polyfit polyval roots fzero diff(numeric)), vẽ (figure plot plot3 hold grid xlabel ylabel zlabel title legend subplot axis xlim ylim zlim meshgrid surf mesh contour bar close clf), symbolic cơ bản (`syms`, `sym`, diff, int, subs, simplify, expand, solve 1 ẩn, double, pretty).
Lỗi tiếng Việt, ví dụ: `Dòng 4: \`x*y\` nhân ma trận 1×5 với 1×5 nên không khớp kích thước. Muốn nhân từng phần tử thì dùng \`x.*y\`.` (tag `dot-operator`). Lỗi cú pháp: `Dòng 3: thiếu \`end\` cho vòng \`for\` mở ở dòng 1.`
Chống treo: đếm bước (`maxSteps`) và kiểm tra `timeoutMs`; vượt => error.kind `timeout`.
`builtinDocs`: ≥ 120 mục, mô tả tiếng Việt.
Test Vitest trong `packages/engine/test/`: ≥ 80 test, phủ lexer/parser/evaluator/builtin/format/lỗi; `meshgrid(1:1000,1:1000)` chạy < 2 s.

**Checks**: hiện thực `check`, `defineChecks`, `loadProblems`, `grade` theo chữ ký trong `packages/checks/src/index.ts`.
- `loadProblems(dir)`: đọc `*.md` (frontmatter bằng `gray-matter`, các mục `## Đề bài`, `## Kết quả mong đợi`, `## Gợi ý 1..3`, `## Lời giải`), import động `<slug>.check.ts` (export default). Xem 2 bài mẫu trong `content/problems/`.
- `grade`: giá trị mong đợi **lấy bằng cách chạy lời giải mẫu** (seed cố định). Điểm từng tiêu chí = weight / tổng weight × 10, làm tròn 0.25. Verdict theo bảng mục 6.1. `function` check: các case cố định + `randomCases` bộ số nguyên dương ngẫu nhiên 1..100 cùng số tham số, seed cố định. `ast` check: dựa trên AST thật (không tìm chuỗi, comment không tính).
- Câu `message` theo mục 13 ("Đúng rồi!", "Gần được rồi: 7.5/10. Xem 1 tiêu chí chưa đạt bên dưới.").
Test trong `packages/checks/test/`: mọi lời giải trong `content/problems` đạt 10/10, mọi starter trượt (< 10), và các ca sai điển hình.

## B. Antigravity — `apps/api`

Fastify 5 + `fastify-type-provider-zod` + schema từ `@mlab/schemas`. DB: **PGlite** (Postgres nhúng, thư mục `PGLITE_DIR`) qua `drizzle-orm/pglite`; tạo bảng bằng SQL migration chạy lúc khởi động. Mọi route có tiền tố `/api`. Cổng `API_PORT` (3001). Chạy bằng `tsx`.

Bảng (theo mục 9, rút gọn): `users`, `sessions`, `admin_audit_log`, `problem_progress`, `submissions`, `drafts`, `xp_events`, `hint_unlocks`.

Bài tập: lúc khởi động gọi `loadProblems(<repo>/content/problems)` từ `@mlab/checks`, giữ trong bộ nhớ. Chấm: gọi `grade()` trực tiếp (đồng bộ) — chưa cần hàng đợi.

Endpoint MVP (response đúng schema trong `@mlab/schemas`):
- `POST /api/auth/login` (LoginRequest → LoginResponse; khóa 15 phút sau 5 lần sai theo tài khoản; 20 lần/15 phút theo IP; sai thì "Tên đăng nhập hoặc mật khẩu không đúng."; tài khoản khóa thì "Tài khoản đã bị khóa. Liên hệ quản trị viên."; username không phân biệt hoa thường).
- `POST /api/auth/logout`, `POST /api/auth/change-password` (thu hồi mọi phiên khác), `GET /api/auth/sessions`, `DELETE /api/auth/sessions/:id`.
- `GET /api/me`.
- `GET /api/problems` (ProblemListQuery → ProblemListResponse), `GET /api/problems/:slug` (ProblemDetail — **không bao giờ** chứa lời giải/hidden tests trừ khi solutionSeen hoặc đã giải; hint body chỉ khi đã mở).
- `POST /api/problems/:slug/hints/:level` (phải mở theo thứ tự), `POST /api/problems/:slug/solution`.
- `GET|PUT /api/problems/:slug/draft` `{ code, files }`.
- `POST /api/submissions` (SubmitRequest → Submission; 10 lần/phút/user; XP chỉ cộng lần đầu đạt 10/10 theo `solveXp`), `GET /api/submissions/:id`, `GET /api/problems/:slug/submissions`.
- Admin (role admin; ta chỉ reset mật khẩu): `GET /api/admin/users`, `POST /api/admin/users` (mật khẩu tạm 10 ký tự, trả một lần), `POST /api/admin/users/import` (CSV text body `username,display_name,cohort,role` → preview rows), `POST /api/admin/users/import/commit` (→ CSV `username,temp_password`), `PATCH /api/admin/users/:id`, `POST /api/admin/users/:id/reset-password`, `POST /api/admin/users/:id/revoke-sessions`, `DELETE /api/admin/users/:id` (xóa mềm), `GET /api/admin/audit-log`.
- CLI `pnpm admin:create <username> <password>` tạo admin đầu tiên.

Auth: mật khẩu Argon2id (`@node-rs/argon2`); session token ngẫu nhiên 32 byte, lưu DB **dạng băm SHA-256**; cookie `mlab_sid` httpOnly, SameSite=Lax, Secure khi production; remember=true → 30 ngày, không thì cookie phiên. `mustChangePassword` = true thì mọi route trừ `/api/auth/*` và `/api/me` trả 403 `MUST_CHANGE_PASSWORD`. Mật khẩu tạm hết hạn sau 7 ngày. CSRF: yêu cầu header `X-Requested-With: mlab` cho mọi request không phải GET.
Lỗi: `{ error: { code, message } }`, message tiếng Việt.
Test Vitest (`apps/api/test/`, dùng `app.inject`, PGlite in-memory): login/khóa/đổi mật khẩu, chặn route khi chưa đăng nhập, không rò lời giải, nộp lời giải đúng => accepted + XP, nộp lại không cộng XP, import CSV.

## C. Antigravity — `apps/web` + `packages/ui`

Vite + React 19 + React Router 7 + TanStack Query + Zustand + Radix + CodeMirror 6 + lucide-react + KaTeX + marked + DOMPurify. Dev server proxy `/api` → `http://localhost:3001`.
- `packages/ui/src/tokens.css`: toàn bộ token mục 4.2–4.4 (sáng/tối qua `[data-theme]` + `prefers-color-scheme`). Font Be Vietnam Pro + JetBrains Mono (Google Fonts link).
- Trang: `/login`, `/first-login`, `/problems` (mục 5.2: bảng, chip chủ đề, lọc độ khó/trạng thái, lọc ghi vào URL, tìm kiếm, nút Ngẫu nhiên, cột tiến độ, skeleton, empty state, thẻ trên mobile), `/problems/:slug` (mục 5.3: split pane kéo được; tabs trái Đề bài/Lời giải/Bài nộp; editor CodeMirror 6 với chế độ MATLAB StreamLanguage, autocomplete từ `builtinDocs`, lint từ `parse()`; tabs file khi có `functionFiles`; console tabs Kết quả chấm/Command Window/Figure/Workspace/Input; nút Chạy chạy engine trong **Web Worker** (`run()` từ `@mlab/engine`), Nộp gọi API; vẽ Figure lên canvas từ figure model; tự lưu nháp; phím tắt Ctrl Enter / Ctrl Shift Enter / Esc), `/admin/users` (bảng, cấp tài khoản hiện mật khẩu tạm một lần + nút Sao chép, nhập CSV có xem trước, menu thao tác).
- Thanh điều hướng desktop theo mục 3. Mọi route trừ `/login` chuyển về `/login?next=…` khi `GET /api/me` trả 401.
- Không emoji; icon Lucide; mọi IconButton có `aria-label`. Nhãn độ khó là chữ Dễ/Vừa/Khó.
