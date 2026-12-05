---
slug: bt11-xap-xi-tich-phan-hinh-thang
number: 110
title: "Hàm xấp xỉ tích phân theo quy tắc hình thang"
topic: func
level: 3
premium: true
source: "BT_11.pdf · Bài 10–11"
tags: [function, for, trapezoid]
starter: |
  I1 = Xapxi_tichphan(@(x) exp(x), 0, pi, 20);
  I2 = Xapxi_tichphan(@(x) 1 ./ (x.^2 + 2), 0, 1, 20);
functionFiles:
  Xapxi_tichphan.m: |
    function I = Xapxi_tichphan(f, a, b, N)
    % Quy tắc hình thang trên [a, b] chia thành N đoạn bằng nhau
    I = 0;
    end
---

## Đề bài
Viết hàm `I = Xapxi_tichphan(f, a, b, N)` trong file `Xapxi_tichphan.m` tính xấp xỉ tích phân xác định bằng **quy tắc hình thang** với $N$ đoạn chia đều $\Delta x = \frac{b - a}{N}$, $x_i = a + i\Delta x$ ($i = 0, \dots, N$):

$$I \approx \frac{\Delta x}{2} \sum_{i=0}^{N-1} \bigl[f(x_i) + f(x_{i+1})\bigr]$$

Áp dụng với `N = 20` tính `I1` cho $\int_0^\pi e^x\,dx$ và `I2` cho $\int_0^1 \frac{1}{x^2 + 2}\,dx$. Không dùng `trapz` hay `integral`.

## Kết quả mong đợi
`I1 ≈ 22.1862` (chính xác $e^\pi - 1 \approx 22.1407$) và `I2 ≈ 0.43516` (chính xác $\frac{1}{\sqrt{2}}\arctan\frac{1}{\sqrt{2}} \approx 0.43521$).

## Gợi ý 1
Tính `dx = (b - a) / N;`, lặp `i = 0:N-1` với `x1 = a + i*dx; x2 = a + (i+1)*dx;` và cộng `0.5 * dx * (f(x1) + f(x2))`.

## Gợi ý 2
Cũng có thể tính nhanh bằng `0.5 * f(a) + sum(f(x_giua)) + 0.5 * f(b)` nhân với `dx`.

## Gợi ý 3
```matlab
function I = Xapxi_tichphan(f, a, b, N)
dx = (b - a) / N;
I = 0;
for i = 0:N-1
    I = I + 0.5 * dx * (f(a + i*dx) + f(a + (i+1)*dx));
end
end
```

## Lời giải
```matlab
I1 = Xapxi_tichphan(@(x) exp(x), 0, pi, 20);
I2 = Xapxi_tichphan(@(x) 1 ./ (x.^2 + 2), 0, 1, 20);
```
```matlab
% file: Xapxi_tichphan.m
function I = Xapxi_tichphan(f, a, b, N)
dx = (b - a) / N;
I = 0;
for i = 0:N-1
    x1 = a + i * dx;
    x2 = a + (i + 1) * dx;
    I = I + 0.5 * dx * (f(x1) + f(x2));
end
end
```

**Đáp án:** quy tắc hình thang hội tụ bậc hai $O(1/N^2)$ nên với `N = 20` cho độ chính xác tốt trên các hàm trơn.
