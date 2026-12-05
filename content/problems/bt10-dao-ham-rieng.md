---
slug: bt10-dao-ham-rieng
number: 100
title: "Tính các đạo hàm riêng bậc 1, bậc 2 và hỗn hợp"
topic: symbolic
level: 2
source: "BT_10.pdf · Bài 3"
tags: [syms, diff, partial]
starter: |
  syms x y
  f = x^2 + x*y + y^2 + y;
  g = exp(x) * cos(y);
  % Tính fx, fxx, fxy, fy, fyy và gx, gy
---

## Đề bài
Khai báo hai biến ký hiệu `syms x y`. Cho $f(x, y) = x^2 + xy + y^2 + y$ và $g(x, y) = e^x \cos(y)$. Tính các đạo hàm riêng:

- Của `f`: `fx` ($\frac{\partial f}{\partial x}$), `fxx` ($\frac{\partial^2 f}{\partial x^2}$), `fxy` ($\frac{\partial^2 f}{\partial x \partial y}$), `fy` ($\frac{\partial f}{\partial y}$), `fyy` ($\frac{\partial^2 f}{\partial y^2}$).
- Của `g`: `gx` ($\frac{\partial g}{\partial x}$) và `gy` ($\frac{\partial g}{\partial y}$).

## Kết quả mong đợi
`fx = 2x + y`, `fxx = 2`, `fxy = 1`, `fy = x + 2y + 1`, `fyy = 2`; `gx = exp(x)*cos(y)`, `gy = -exp(x)*sin(y)`.

## Gợi ý 1
Đạo hàm riêng theo `x` là `diff(f, x)`, bậc hai theo `x` là `diff(f, x, 2)`.

## Gợi ý 2
Đạo hàm hỗn hợp tính tuần tự: `fxy = diff(diff(f, x), y);`.

## Gợi ý 3
```matlab
syms x y
f = x^2 + x*y + y^2 + y; g = exp(x) * cos(y);
fx = diff(f, x); fxx = diff(f, x, 2); fxy = diff(fx, y);
fy = diff(f, y); fyy = diff(f, y, 2);
gx = diff(g, x); gy = diff(g, y);
```

## Lời giải
```matlab
syms x y
f = x^2 + x*y + y^2 + y;
g = exp(x) * cos(y);
fx = diff(f, x);
fxx = diff(f, x, 2);
fxy = diff(fx, y);
fy = diff(f, y);
fyy = diff(f, y, 2);
gx = diff(g, x);
gy = diff(g, y);
```

**Đáp án:** khi lấy đạo hàm riêng theo `x`, biến `y` được xem như hằng số (và ngược lại).
