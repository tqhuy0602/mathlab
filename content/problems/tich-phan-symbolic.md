---
slug: tich-phan-symbolic
number: 27
title: Nguyên hàm và tích phân xác định symbolic
topic: symbolic
level: 2
source: "Đề 2 · 2023–2024"
tags: [syms, int, double]
starter: |
  syms x
  f = 3*x^2 - 4*x + cos(2*x);
  % Tìm nguyên hàm F và giá trị số I_num của tích phân trên [0, pi/2]
  F = x;
  I_num = 0;
---

## Đề bài
Xét hàm số $f(x) = 3x^2 - 4x + \cos(2x)$ với biến ký hiệu `x` (`syms x`). Hãy viết chương trình MATLAB:

1. Tìm một nguyên hàm của `f` theo `x` bằng hàm `int`, lưu vào biến symbolic `F`.
2. Tính tích phân xác định sau bằng hàm `int` rồi chuyển sang số thực `double` lưu vào biến `I_num`:
   $$I = \int_{0}^{\pi/2} \bigl(3x^2 - 4x + \cos(2x)\bigr)\,dx$$

## Kết quả mong đợi
- `F` tương đương $x^3 - 2x^2 + \frac{1}{2}\sin(2x)$.
- `I_num ≈ -1.0590` (giá trị chính xác là $\frac{\pi^3}{8} - \frac{\pi^2}{2}$).

## Gợi ý 1
Hàm `int(f, x)` trả về nguyên hàm; thêm cận dưới và cận trên `int(f, x, a, b)` để tính tích phân xác định.

## Gợi ý 2
Dùng `F = int(f, x);` và `I_num = double(int(f, x, 0, pi/2));`.

## Gợi ý 3
```matlab
syms x
f = 3*x^2 - 4*x + cos(2*x);
F = int(f, x);
I = int(f, x, 0, ...);
I_num = double(I);
```

## Lời giải
```matlab
syms x
f = 3*x^2 - 4*x + cos(2*x);
F = int(f, x);
I = int(f, x, 0, pi/2);
I_num = double(I);
```

**Đáp án:** `F = x^3 - 2*x^2 + sin(2*x)/2`, `I_num = pi^3/8 - pi^2/2 ≈ -1.059018`.

- Dòng 3: `int(f, x)` tìm nguyên hàm ký hiệu (hằng số tích phân bằng `0`).
- Dòng 4–5: `int(f, x, 0, pi/2)` thế cận từ $0$ đến $\pi/2$ và `double(I)` trả về giá trị số thực `-1.0590176...`.

**Lỗi hay gặp:**
- Nhầm cận trên thành `pi` thay vì `pi/2`.
- Quên gọi `double(...)` khi lưu vào `I_num`.
