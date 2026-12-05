---
slug: bt10-tich-phan-boi-2-trung-diem
number: 106
title: "Hàm tính tích phân bội hai bằng quy tắc trung điểm"
topic: func
level: 3
premium: true
source: "BT_10.pdf · Bài 11 · Đề 1 2024–2025"
tags: [function, for, integral2, midpoint]
starter: |
  I = Tichphanboi2(@(x, y) x - 3*y.^2, 0, 2, 1, 2, 20, 30);
functionFiles:
  Tichphanboi2.m: |
    function I = Tichphanboi2(f, a, b, c, d, m, n)
    % Quy tắc trung điểm trên hình chữ nhật [a, b] x [c, d] với m x n ô
    I = 0;
    end
---

## Đề bài
Viết hàm `I = Tichphanboi2(f, a, b, c, d, m, n)` trong file `Tichphanboi2.m` tính xấp xỉ tích phân bội 2 trên hình chữ nhật $R = [a, b] \times [c, d]$ bằng **công thức trung điểm**:

$$I \approx \sum_{i=1}^{m} \sum_{j=1}^{n} f(\bar{x}_i, \bar{y}_j)\,\Delta x\,\Delta y$$

với $\Delta x = \frac{b - a}{m}, \Delta y = \frac{d - c}{n}$, $\bar{x}_i = a + (i - 0.5)\Delta x$, $\bar{y}_j = c + (j - 0.5)\Delta y$.

Áp dụng tính `I` cho $\iint_R (x - 3y^2)\,dA$ trên $[0, 2] \times [1, 2]$ với `m = 20, n = 30`. Không dùng `integral2`.

## Kết quả mong đợi
`I ≈ -11.9994` (giá trị giải tích chính xác bằng `-12`).

## Gợi ý 1
Tính `dx = (b - a) / m; dy = (d - c) / n; dA = dx * dy;`.

## Gợi ý 2
Dùng hai vòng `for i = 1:m` và `for j = 1:n`, cộng `f(a + (i-0.5)*dx, c + (j-0.5)*dy) * dA`.

## Gợi ý 3
```matlab
function I = Tichphanboi2(f, a, b, c, d, m, n)
dx = (b - a) / m; dy = (d - c) / n;
I = 0;
for i = 1:m
    xm = a + (i - 0.5) * dx;
    for j = 1:n
        ym = c + (j - 0.5) * dy;
        I = I + f(xm, ym) * dx * dy;
    end
end
end
```

## Lời giải
```matlab
I = Tichphanboi2(@(x, y) x - 3 * y.^2, 0, 2, 1, 2, 20, 30);
```
```matlab
% file: Tichphanboi2.m
function I = Tichphanboi2(f, a, b, c, d, m, n)
dx = (b - a) / m;
dy = (d - c) / n;
I = 0;
for i = 1:m
    xm = a + (i - 0.5) * dx;
    for j = 1:n
        ym = c + (j - 0.5) * dy;
        I = I + f(xm, ym) * dx * dy;
    end
end
end
```

**Đáp án:** câu 2b Đề 1 cuối kỳ 2024–2025. Giá trị chính xác là $\int_0^2 \int_1^2 (x - 3y^2)\,dy\,dx = \int_0^2 (x - 7)\,dx = 2 - 14 = -12$, còn công thức trung điểm với $m=20, n=30$ cho `-11.999444`.
