---
slug: giai-phuong-trinh-symbolic
number: 28
title: Giải phương trình và lập tiếp tuyến bằng symbolic
topic: symbolic
level: 3
source: "Đề 4 · 2024–2025"
tags: [syms, solve, diff, subs, double]
starter: |
  syms x
  % 1. Giải 2*x^2 - 5*x - 3 == 0 bằng solve, lưu vào nghiem
  % 2. Lập tiếp tuyến của y = x^3 - 3*x + 1 tại x0 = 2 (hệ số góc k, biểu thức tt)
  nghiem = [0; 0];
  k = 0;
  tt = x;
---

## Đề bài
Dùng công cụ symbolic (`syms x`) để giải hai bài toán giải tích sau:

1. Giải phương trình $2x^2 - 5x - 3 = 0$ bằng hàm `solve`, lưu vector nghiệm vào biến `nghiem`.
2. Cho đường cong $y = x^3 - 3x + 1$. Tại điểm có hoành độ $x_0 = 2$:
   - Tính hệ số góc tiếp tuyến $k = y'(2)$ (kiểu số thực `double`), lưu vào biến `k`.
   - Lập phương trình tiếp tuyến $y = k(x - x_0) + y(x_0)$ dạng biểu thức symbolic theo `x`, lưu vào biến `tt`.

## Kết quả mong đợi
- `nghiem = [-0.5; 3]`
- `k = 9`
- `tt` tương đương $9x - 15$.

## Gợi ý 1
Phương trình trong `solve` dùng toán tử `==` (ví dụ `solve(2*x^2 - 5*x - 3 == 0, x)`). Tiếp tuyến tại $x_0$ có công thức $tt = y'(x_0)(x - x_0) + y(x_0)$.

## Gợi ý 2
Dùng `solve`, `diff`, `subs`, `double`.

## Gợi ý 3
```matlab
syms x
nghiem = solve(2*x^2 - 5*x - 3 == 0, x);

y = x^3 - 3*x + 1;
dy = diff(y, x);
x0 = 2;
y0 = double(subs(y, x, x0));
k = double(subs(dy, x, x0));
tt = k * (x - x0) + ...;
```

## Lời giải
```matlab
syms x
nghiem = solve(2*x^2 - 5*x - 3 == 0, x);

y = x^3 - 3*x + 1;
dy = diff(y, x);
x0 = 2;
y0 = double(subs(y, x, x0));
k = double(subs(dy, x, x0));
tt = k * (x - x0) + y0;
```

**Đáp án:** `nghiem = [-0.5; 3]`, `k = 9`, `tt = 9*x - 15`.

- Dòng 2: `solve(2*x^2 - 5*x - 3 == 0, x)` trả về vector cột gồm hai nghiệm thực sắp tăng dần `[-0.5; 3]`.
- Dòng 4–8: tính đạo hàm $y'(x) = 3x^2 - 3$, thay $x_0 = 2$ được tung độ $y_0 = 3$ và hệ số góc $k = 9$.
- Dòng 9: phương trình tiếp tuyến là $9(x - 2) + 3 = 9x - 15$.

**Lỗi hay gặp:**
- Dùng dấu `=` thay cho `==` bên trong hàm `solve(...)`.
- Nhầm công thức tiếp tuyến thành `k * x + y0` (quên trừ `x0`).
