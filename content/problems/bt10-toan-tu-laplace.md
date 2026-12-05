---
slug: bt10-toan-tu-laplace
number: 103
title: "Tính toán tử Laplace của hàm nhiều biến bằng symbolic"
topic: symbolic
level: 3
premium: true
source: "BT_10.pdf · Bài 7 · Đề 2 lần 2 · Mẫu đề 2021"
tags: [syms, diff, laplace]
starter: |
  syms x y
  f = sin(x) * cos(y) + 2 * sin(x * y);
  g = sin(x^2 + y^2) / (x^2 + y^2);
  % Tính Lap_f và Lap_g
---

## Đề bài
Toán tử Laplace của hàm 2 biến được định nghĩa là:

$$\Delta f = \frac{\partial^2 f}{\partial x^2} + \frac{\partial^2 f}{\partial y^2}$$

Dùng `syms x y` và `diff` tính toán tử Laplace cho hai hàm đề thi:
1. `Lap_f` cho $f(x, y) = \sin(x)\cos(y) + 2\sin(xy)$.
2. `Lap_g` cho $g(x, y) = \frac{\sin(x^2 + y^2)}{x^2 + y^2}$.

## Kết quả mong đợi
`Lap_f` và `Lap_g` tương đương biểu thức $\frac{\partial^2}{\partial x^2} + \frac{\partial^2}{\partial y^2}$ của từng hàm.

## Gợi ý 1
Áp dụng trực tiếp `diff(f, x, 2) + diff(f, y, 2)`.

## Gợi ý 2
Không cần tự rút gọn bằng tay — hệ thống kiểm tra tương đương symbolic tại 10 điểm ngẫu nhiên.

## Gợi ý 3
```matlab
syms x y
f = sin(x)*cos(y) + 2*sin(x*y);
g = sin(x^2 + y^2) / (x^2 + y^2);
Lap_f = diff(f, x, 2) + diff(f, y, 2);
Lap_g = diff(g, x, 2) + diff(g, y, 2);
```

## Lời giải
```matlab
syms x y
f = sin(x) * cos(y) + 2 * sin(x * y);
g = sin(x^2 + y^2) / (x^2 + y^2);
Lap_f = diff(f, x, 2) + diff(f, y, 2);
Lap_g = diff(g, x, 2) + diff(g, y, 2);
```

**Đáp án:** `Lap_f = -2*sin(x)*cos(y) - 2*(x^2 + y^2)*sin(x*y)`, còn `Lap_g` tính chính xác bằng quy tắc đạo hàm thương hai lần.
