---
slug: bt11-tich-phan-boi-2-nang-cao
number: 111
title: "Tính tích phân bội hai có cận hằng và cận biến bằng integral2"
topic: basic
level: 3
premium: true
source: "BT_11.pdf · Bài 12"
tags: [integral2, anonymous]
starter: |
  % Dùng integral2 tính 3 tích phân bội hai I1, I2, I3
  I1 = 0;
  I2 = 0;
  I3 = 0;
---

## Đề bài
Sử dụng hàm `integral2` tính 3 tích phân bội hai sau:

1. $I_1 = \int_{0}^{0.5} \int_{0}^{0.5} e^{y - x}\,dy\,dx$
2. $I_2 = \int_{-\pi}^{3\pi/2} \int_{0}^{2\pi} (y\sin x + x\cos y)\,dy\,dx$
3. $I_3 = \int_{0}^{\pi/4} \int_{0}^{\sin x} \frac{1}{\sqrt{1 - y^2}}\,dy\,dx$

## Kết quả mong đợi
`I1 ≈ 0.255252`, `I2 ≈ -19.739209` ($-2\pi^2$), `I3 ≈ 0.308425` ($\pi^2 / 32$).

## Gợi ý 1
Cú pháp: `integral2(@(x, y) ..., xmin, xmax, ymin, ymax)`, trong đó `ymin` và `ymax` có thể là hàm ẩn danh của `x` (như `@(x) sin(x)`).

## Gợi ý 2
Ở $I_3$, cận trên của `y` là `@(x) sin(x)`, biểu thức trong dấu tích phân là `@(x, y) 1 ./ sqrt(1 - y.^2)`.

## Gợi ý 3
```matlab
I1 = integral2(@(x, y) exp(y - x), 0, 0.5, 0, 0.5);
I2 = integral2(@(x, y) y.*sin(x) + x.*cos(y), -pi, 3*pi/2, 0, 2*pi);
I3 = integral2(@(x, y) 1 ./ sqrt(1 - y.^2), 0, pi/4, 0, @(x) sin(x));
```

## Lời giải
```matlab
I1 = integral2(@(x, y) exp(y - x), 0, 0.5, 0, 0.5);
I2 = integral2(@(x, y) y .* sin(x) + x .* cos(y), -pi, 3*pi/2, 0, 2*pi);
I3 = integral2(@(x, y) 1 ./ sqrt(1 - y.^2), 0, pi/4, 0, @(x) sin(x));
```

**Đáp án:** `I1 ≈ 0.255252`, `I2 = -2*pi^2 ≈ -19.739209`, `I3 = pi^2/32 ≈ 0.308425` (vì $\int_0^{\sin x} \frac{dy}{\sqrt{1-y^2}} = \arcsin(\sin x) = x$, nên $\int_0^{\pi/4} x\,dx = \frac{\pi^2}{32}$).
