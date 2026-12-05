---
slug: bt3m-tao-vector-bieu-thuc
number: 68
title: "Tạo vector từ các biểu thức số học"
topic: basic
level: 1
source: "BT3_Matran.pdf · Bài 1"
tags: [vector, sqrt, log10]
starter: |
  x = 1.5;
  y = 4.6;
  % Tạo các vector hàng v1, v2, v3
  v1 = [];
  v2 = [];
  v3 = [];
---

## Đề bài
Cho `x = 1.5; y = 4.6;`. Sử dụng hai biến `x, y` tạo 3 vector hàng sau:

- `v1` $= [x,\ x + y,\ x - y,\ xy]$
- `v2` $= [\sqrt{x},\ \frac{1}{x + y},\ x^y,\ x^2 + y^2]$
- `v3` $= [(x^4 + y^5)^{1/4},\ x \log_{10}(y),\ \sqrt{x + y + 1}]$

## Kết quả mong đợi
`v1 = [1.5, 6.1, -3.1, 6.9]`, cùng `v2` (`1×4`) và `v3` (`1×3`) đúng giá trị.

## Gợi ý 1
Căn bậc 4 viết là `(x^4 + y^5)^(1/4)`; logarit cơ số 10 là `log10(y)`.

## Gợi ý 2
Đặt các phần tử cách nhau bằng dấu phẩy `,` trong cặp ngoặc vuông `[...]` để tránh nhầm dấu cách khi có toán tử `+` hoặc `-`.

## Gợi ý 3
```matlab
x = 1.5; y = 4.6;
v1 = [x, x + y, x - y, x * y];
v2 = [sqrt(x), 1 / (x + y), x^y, x^2 + y^2];
v3 = [(x^4 + y^5)^(1/4), x * log10(y), sqrt(x + y + 1)];
```

## Lời giải
```matlab
x = 1.5;
y = 4.6;
v1 = [x, x + y, x - y, x * y];
v2 = [sqrt(x), 1 / (x + y), x^y, x^2 + y^2];
v3 = [(x^4 + y^5)^(1/4), x * log10(y), sqrt(x + y + 1)];
```

**Đáp án:** `v1 = [1.5, 6.1, -3.1, 6.9]`, `v2 ≈ [1.2247, 0.1639, 6.4568, 23.4100]`, `v3 ≈ [6.7408, 0.9941, 2.6646]`.
