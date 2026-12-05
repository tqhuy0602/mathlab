# MATLAB Lab

Nền tảng luyện MATLAB ôn thi cuối kỳ. Đặc tả: `docs/SPEC.md`. Phạm vi MVP hiện tại và phân công: `docs/TASKS.md`.

## Chạy trên máy dev

```bash
pnpm install
(cd apps/api && pnpm admin:create admin "<mật-khẩu>") # DB PGlite ở apps/api/data/pg
pnpm dev                                            # API :3001 + web :5173
```

Mở http://localhost:5173, đăng nhập admin, vào **Quản trị** để cấp tài khoản sinh viên.

### Tài khoản và đăng nhập

- Người dùng gửi yêu cầu đăng ký hoặc cấp lại mật khẩu tại trang đăng nhập. Lưu mã tra cứu để xem kết quả trên thiết bị khác.
- Quản trị viên đối chiếu giao dịch đăng ký hoặc xác minh người yêu cầu cấp lại qua kênh liên hệ đã biết trước khi duyệt. Mật khẩu tạm có hạn bảy ngày và phải được đổi sau khi đăng nhập.
- Trong **Hồ sơ của tôi**, người dùng có thể sửa tên hiển thị, cập nhật ngày thi và thu hồi phiên trên thiết bị khác. Đổi mật khẩu sẽ thu hồi toàn bộ phiên còn lại.
- Khi triển khai lần đầu, có thể tạo admin bằng lệnh trên hoặc đặt `ADMIN_USERNAME` và `ADMIN_PASSWORD` trong môi trường API trước khi khởi động. Với dữ liệu đã từng được khởi tạo bằng tài khoản mặc định, hãy đổi mật khẩu admin và khóa hoặc đổi mật khẩu tài khoản demo. Cấu hình khởi tạo chỉ áp dụng cho tài khoản mới.
- Nếu API đứng sau reverse proxy tin cậy, đặt `TRUST_PROXY_HOPS` bằng số proxy thực tế để giới hạn lượt đăng nhập theo IP. Nếu giao diện chạy trên origin riêng, thêm origin đó vào `WEB_ORIGIN`.

### AI Tutor Premium

Mở tab **AI Tutor** trong bài tập sau khi kích hoạt Premium. Mặc định, Tutor gọi Ollama trên cùng
máy với API để chạy Qwen3 4B. Chế độ này không cần khóa API và không phát sinh phí theo lượt hỏi.
Nếu máy chưa có Ollama, cài đặt và tải mô hình một lần trên macOS như sau.

```bash
brew install ollama
brew services run ollama
ollama pull qwen3:4b
```

Khi Ollama không khả dụng, Tutor tự dùng bộ phân tích tích hợp. Đặt `AI_TUTOR_MODE=builtin` để
luôn dùng bộ phân tích. Chỉ khi chủ động đặt `AI_TUTOR_MODE=cloud` và cấu hình khóa trên máy chủ,
Tutor mới gọi Gemini hoặc OpenAI. Chi phí chế độ cloud phụ thuộc gói của API key.

Trong Workspace, Tutor giữ hội thoại khi chuyển tab. Khi dùng mô hình, Tutor cung cấp mã MATLAB,
đề bài, kết quả liên quan và tối đa ba lượt hỏi đáp trước để trả lời câu hỏi tiếp theo.

## Kiểm tra

```bash
pnpm typecheck && pnpm test
```

## Cấu trúc

- `packages/engine` — trình thông dịch MATLAB (TypeScript, chạy được trong Web Worker và Node)
- `packages/checks` — nạp bài từ `content/problems`, chấm theo tiêu chí có trọng số
- `packages/schemas` — schema Zod dùng chung web/API
- `packages/ui` — design tokens
- `apps/api` — Fastify + PGlite, tài khoản đóng, chấm bài trong worker thread
- `apps/web` — Vite + React + CodeMirror 6
- `content/problems` — đề bài (`<slug>.md` + `<slug>.check.ts`)
