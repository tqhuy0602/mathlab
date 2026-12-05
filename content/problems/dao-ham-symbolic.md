---
slug: dao-ham-symbolic
number: 26
title: Đạo hàm bậc 1 và bậc 2 bằng symbolic
topic: symbolic
level: 2
source: "Đề 1 · 2023–2024"
tags: [syms, diff, subs, double]
starter: |
  syms x
  f = x^3 * sin(x) + exp(2*x);
  % Tính đạo hàm cấp 1 (df1), cấp 2 (df2) và giá trị df1 tại x = 0 (g0)
  df1 = x;
  df2 = x;
  g0 = 0;
---

## Đề bài
Cho hàm số $f(x) = x^3 \sin(x) + e^{2x}$ với biến ký hiệu `x` (`syms x`). Hãy viết chương trình MATLAB:

1. Tính đạo hàm cấp 1 của `f` theo `x` bằng `diff`, lưu vào biến `df1`.
2. Tính đạo hàm cấp 2 của `f` theo `x` bằng `diff`, lưu vào biến `df2`.
3. Tính giá trị số thực của `df1` tại $x = 0$, lưu vào biến `g0`.

## Kết quả mong đợi
- `df1` tương đương $3x^2\sin(x) + x^3\cos(x) + 2e^{2x}$.
- `df2` tương đương $6x\sin(x) + 6x^2\cos(x) - x^3\sin(x) + 4e^{2x}$.
- `g0 = 2`.

## Gợi ý 1
Hàm `diff(f, x)` tính đạo hàm cấp 1 theo `x`; thêm đối số thứ ba `diff(f, x, 2)` (hoặc `diff(df1, x)`) để tính đạo hàm cấp 2.

## Gợi ý 2
Dùng `diff`, `subs(df1, x, 0)` và `double`.

## Gợi ý 3
```matlab
syms x
f = x^3 * sin(x) + exp(2*x);
df1 = diff(f, x);
df2 = diff(f, x, ...);
g0 = double(subs(df1, x, 0));
```

## Lời giải
```matlab
syms x
f = x^3 * sin(x) + exp(2*x);
df1 = diff(f, x);
df2 = diff(f, x, 2);
g0 = double(subs(df1, x, 0));
```

**Đáp án:**
- `df1 = 3*x^2*sin(x) + x^3*cos(x) + 2*exp(2*x)`
- `df2 = 6*x*sin(x) + 6*x^2*cos(x) - x^3*sin(x) + 4*exp(2*x)`
- `g0 = 2`

- Dòng 3: `diff(f, x)` áp dụng quy tắc đạo hàm tích cho $x^3\sin(x)$ và đạo hàm hàm hợp cho $e^{2x}$.
- Dòng 4: `diff(f, x, 2)` tính trực tiếp đạo hàm bậc hai.
- Dòng 5: thay $x = 0$ vào `df1` cho $0 + 0 + 2e^0 = 2$.

**Lỗi hay gặp:**
- Viết `e^(2*x)` thay vì `exp(2*x)` (trong MATLAB không có hằng số `e`).
- Quên dấu `*` giữa `2` và `x` (`2x` là lỗi cú pháp trong MATLAB).
