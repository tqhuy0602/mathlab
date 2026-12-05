---
slug: bt5-tich-phan-diem-giua
number: 67
title: "Hàm xấp xỉ tích phân bằng quy tắc điểm giữa"
topic: func
level: 3
source: "BT_5.pdf · Bài 9 · Mẫu đề 2021"
tags: [function, for, integral, midpoint]
starter: |
  % Áp dụng hàm Tichphan tính I1 và I2 với n = 100
  I1 = Tichphan(@(x) x.^2, 0, 1, 100);
  I2 = Tichphan(@(x) sin(x), 0, pi, 100);
functionFiles:
  Tichphan.m: |
    function I = Tichphan(f, a, b, n)
    % Quy tắc điểm giữa với n khoảng chia trên [a, b]
    I = 0;
    end
---

## Đề bài
Viết hàm `I = Tichphan(f, a, b, n)` trong file `Tichphan.m` tính xấp xỉ tích phân xác định bằng **quy tắc điểm giữa**:

$$\int_a^b f(x)\,dx \approx \sum_{i=1}^{n} f(\bar{x}_i)\,\Delta x, \quad \Delta x = \frac{b - a}{n}, \quad x_i = a + (i - 1)\Delta x, \quad \bar{x}_i = \frac{x_i + x_{i+1}}{2}$$

Sau đó trong script chính áp dụng hàm vừa viết với `n = 100` để tính:
- `I1` cho $\int_0^1 x^2\,dx$
- `I2` cho $\int_0^\pi \sin(x)\,dx$

Không dùng hàm `integral` hay `trapz`.

## Kết quả mong đợi
`I1 ≈ 0.333325` (xấp xỉ $1/3$) và `I2 ≈ 2.000082` (xấp xỉ $2$).

## Gợi ý 1
Điểm giữa của đoạn thứ `i` là `xm = a + (i - 0.5) * dx`, tương đương `(xi + xi_next) / 2`.

## Gợi ý 2
Cộng dồn `f(xm) * dx` với `i = 1:n`, hoặc vector hóa bằng `dx = (b - a)/n; xm = a + ((1:n) - 0.5)*dx; I = sum(f(xm)) * dx;`.

## Gợi ý 3
```matlab
function I = Tichphan(f, a, b, n)
dx = (b - a) / n;
I = 0;
for i = 1:n
    xm = a + (i - 0.5) * dx;
    I = I + f(xm) * dx;
end
end
```

## Lời giải
```matlab
I1 = Tichphan(@(x) x.^2, 0, 1, 100);
I2 = Tichphan(@(x) sin(x), 0, pi, 100);
```
```matlab
% file: Tichphan.m
function I = Tichphan(f, a, b, n)
dx = (b - a) / n;
I = 0;
for i = 1:n
    xm = a + (i - 0.5) * dx;
    I = I + f(xm) * dx;
end
end
```

**Đáp án:** `I1 ≈ 0.333325`, `I2 ≈ 2.000082`.

- Quy tắc điểm giữa có bậc sai số $O(\Delta x^2)$ nên với `n = 100` đã đạt độ chính xác cỡ $10^{-4}$.
