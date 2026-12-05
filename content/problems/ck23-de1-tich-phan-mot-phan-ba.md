---
slug: ck23-de1-tich-phan-mot-phan-ba
number: 120
title: "Đề 1 (2023–2024): Xấp xỉ tích phân điểm chia 1/3 và tìm n"
topic: func
level: 3
premium: true
source: "Cuối kỳ Đề 1 · 2023–2024"
tags: [function, for, while, numeric]
starter: |
  f = @(x) x.^3;
  I6 = Xapxi_tichphan_motphanba(f, 0, 2, 6);
  % Tìm n_min nhỏ nhất sao cho |Xapxi_tichphan_motphanba(f, 0, 2, n) - 4| < 1e-2
  n_min = 0;
functionFiles:
  Xapxi_tichphan_motphanba.m: |
    function I = Xapxi_tichphan_motphanba(f, a, b, n)
    % x*_i = (1/3)*x_i + (2/3)*x_{i+1}
    I = 0;
    end
---

## Đề bài
Bài 5 — Đề thi cuối kỳ 2023–2024:

1. Viết hàm `I = Xapxi_tichphan_motphanba(f, a, b, n)` trong file `Xapxi_tichphan_motphanba.m` tính:
   $$I_n = \sum_{i=1}^{n} f(x_i^*)\,\Delta x, \quad \Delta x = \frac{b - a}{n}, \quad x_i = a + (i - 1)\Delta x, \quad x_i^* = \frac{1}{3}x_i + \frac{2}{3}x_{i+1}$$
2. Áp dụng với $f(x) = x^3$ trên $[0, 2]$ (tích phân đúng $I = 4$): tính `I6` với `n = 6`, và tìm số nguyên dương nhỏ nhất `n_min` để $|I_n - 4| < 10^{-2}$.

## Kết quả mong đợi
`I6 ≈ 4.4047` và `n_min = 267`.

## Gợi ý 1
Điểm lấy mẫu $x_i^* = x_i + \frac{2}{3}\Delta x = a + (i - 1 + \frac{2}{3})\Delta x$.

## Gợi ý 2
Vector hóa trong hàm giúp vòng `while` tìm `n_min` chạy rất nhanh: `dx = (b - a)/n; xs = a + ((0:n-1) + 2/3)*dx; I = sum(f(xs))*dx;`.

## Gợi ý 3
```matlab
function I = Xapxi_tichphan_motphanba(f, a, b, n)
dx = (b - a) / n;
xs = a + ((0:n-1) + 2/3) * dx;
I = sum(f(xs)) * dx;
end
```

## Lời giải
```matlab
f = @(x) x.^3;
I6 = Xapxi_tichphan_motphanba(f, 0, 2, 6);
n_min = 1;
while abs(Xapxi_tichphan_motphanba(f, 0, 2, n_min) - 4) >= 1e-2
    n_min = n_min + 1;
end
```
```matlab
% file: Xapxi_tichphan_motphanba.m
function I = Xapxi_tichphan_motphanba(f, a, b, n)
dx = (b - a) / n;
xs = a + ((0:n-1) + 2/3) * dx;
I = sum(f(xs)) * dx;
end
```

**Đáp án:** `I6 ≈ 4.404664`, `n_min = 267`. Vì $x_i^*$ lệch về bên phải điểm giữa một lượng $\frac{1}{6}\Delta x$, sai số giảm theo bậc $O(1/n)$.
