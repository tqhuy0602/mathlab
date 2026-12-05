---
slug: ck24-de2-tich-phan-hai-phan-nam
number: 124
title: "Đề 2 (2024–2025): Xấp xỉ tích phân điểm chia 2/5"
topic: func
level: 3
premium: true
source: "Cuối kỳ Đề 2 · 2024–2025"
tags: [function, numeric, integral]
starter: |
  f = @(x) sqrt(x);
  I12 = Xapxi_tichphan_haiphannam(f, 1, 2, 12);
functionFiles:
  Xapxi_tichphan_haiphannam.m: |
    function I = Xapxi_tichphan_haiphannam(f, a, b, n)
    % x*_i = (2/5)*x_i + (3/5)*x_{i+1}
    I = 0;
    end
---

## Đề bài
Bài 5 — Đề thi cuối kỳ 2024–2025 (Đề 2):

1. Viết hàm `I = Xapxi_tichphan_haiphannam(f, a, b, n)` trong file `Xapxi_tichphan_haiphannam.m` tính:
   $$I_n = \sum_{i=1}^{n} f(x_i^*)\,\Delta x, \quad \Delta x = \frac{b - a}{n}, \quad x_i = a + (i - 1)\Delta x, \quad x_i^* = \frac{2}{5}x_i + \frac{3}{5}x_{i+1}$$
2. Áp dụng tính `I12` cho $\int_1^2 \sqrt{x}\,dx$ với `n = 12`.

## Kết quả mong đợi
`I12 ≈ 1.2224` (giá trị giải tích $\frac{2}{3}(2\sqrt{2} - 1) \approx 1.21895$).

## Gợi ý 1
Ta có $x_i^* = x_i + \frac{3}{5}\Delta x = a + (i - 1 + 0.6)\Delta x$.

## Gợi ý 2
Cộng dồn `f(xs) * dx` cho `i = 1:n`.

## Gợi ý 3
```matlab
function I = Xapxi_tichphan_haiphannam(f, a, b, n)
dx = (b - a) / n;
xs = a + ((0:n-1) + 3/5) * dx;
I = sum(f(xs)) * dx;
end
```

## Lời giải
```matlab
f = @(x) sqrt(x);
I12 = Xapxi_tichphan_haiphannam(f, 1, 2, 12);
```
```matlab
% file: Xapxi_tichphan_haiphannam.m
function I = Xapxi_tichphan_haiphannam(f, a, b, n)
dx = (b - a) / n;
xs = a + ((0:n-1) + 3/5) * dx;
I = sum(f(xs)) * dx;
end
```

**Đáp án:** `I12 ≈ 1.222440`, gần sát giá trị chính xác `1.218951`.
