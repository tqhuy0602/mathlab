---
slug: sheet-hinh-hoc-vector
number: 132
title: "Vector đơn vị, góc giữa hai vector và hình chiếu trực giao"
topic: matrix
level: 2
source: "Sheet · Chương 1 Bài 15–18"
tags: [vector, dot, norm, acosd]
starter: |
  u = [-3 4 0];
  v = [1 1 4];
  x = [3; 1; 2];
  y = [7; 1; -2];
  % Tính u_unit, goc (độ) giữa u và v, và hình chiếu cột proj của x lên y
  u_unit = [];
  goc = 0;
  proj = [];
---

## Đề bài
Cho `u = [-3 4 0]; v = [1 1 4];` và hai vector cột `x = [3; 1; 2]; y = [7; 1; -2];`. Hãy tính:

1. `u_unit`: vector đơn vị cùng hướng với `u` ($\frac{u}{\|u\|}$).
2. `goc`: góc (tính bằng **độ**) giữa `u` và `v` theo công thức $\arccos\!\left(\frac{u \cdot v}{\|u\|\|v\|}\right)$ (dùng `acosd`).
3. `proj`: hình chiếu trực giao của vector cột `x` lên `y`:
   $$\text{proj} = \frac{x^T y}{y^T y} y$$

## Kết quả mong đợi
`u_unit = [-0.6 0.8 0]`, `goc ≈ 87.2981` độ, `proj = (18/54)*y = [7/3; 1/3; -2/3]`.

## Gợi ý 1
Dùng `norm(u)` để chuẩn hóa `u_unit = u / norm(u)`.

## Gợi ý 2
Góc theo độ: `goc = acosd(dot(u, v) / (norm(u) * norm(v)));`.

## Gợi ý 3
```matlab
u = [-3 4 0]; v = [1 1 4]; x = [3; 1; 2]; y = [7; 1; -2];
u_unit = u / norm(u);
goc = acosd(dot(u, v) / (norm(u) * norm(v)));
proj = ((x' * y) / (y' * y)) * y;
```

## Lời giải
```matlab
u = [-3 4 0];
v = [1 1 4];
x = [3; 1; 2];
y = [7; 1; -2];
u_unit = u / norm(u);
goc = acosd(dot(u, v) / (norm(u) * norm(v)));
proj = ((x' * y) / (y' * y)) * y;
```

**Đáp án:** `u_unit = [-0.6 0.8 0]`, `goc ≈ 87.2981°`, `proj = [2.3333; 0.3333; -0.6667]`.
