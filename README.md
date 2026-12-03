# MATLAB Lab

Nền tảng luyện MATLAB ôn thi cuối kỳ. Đặc tả: `docs/SPEC.md`. Phạm vi MVP hiện tại và phân công: `docs/TASKS.md`.

## Chạy trên máy dev

```bash
pnpm install
cd apps/api && pnpm admin:create admin <mật-khẩu>   # tạo admin đầu tiên (DB PGlite ở apps/api/data/pg)
pnpm dev                                            # API :3001 + web :5173
```

Mở http://localhost:5173, đăng nhập admin, vào **Quản trị** để cấp tài khoản sinh viên.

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
