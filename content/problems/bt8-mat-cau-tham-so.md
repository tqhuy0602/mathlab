---
slug: bt8-mat-cau-tham-so
number: 95
title: "Vẽ mặt cầu đơn vị bằng phương trình tham số 3D"
topic: plot3d
level: 2
source: "BT_8.pdf · Bài 6 · Đề 1 2024–2025"
tags: [meshgrid, mesh, parametric, plot3d]
starter: |
  % Tạo lưới [U, V] với u trong [0, 2*pi] (30 điểm), v trong [-pi/2, pi/2] (20 điểm) và vẽ mặt cầu bằng mesh
---

## Đề bài
Vẽ mặt cầu đơn vị trong không gian 3D theo phương trình tham số:

$$x(u, v) = \cos(v)\cos(u), \quad y(u, v) = \cos(v)\sin(u), \quad z(u, v) = \sin(v)$$

với `u = linspace(0, 2*pi, 30);` và `v = linspace(-pi/2, pi/2, 20);`. Dùng `meshgrid(u, v)` tính `X, Y, Z`, vẽ bằng `mesh(X, Y, Z)`, và đặt đủ `xlabel`, `ylabel`, `zlabel`, `title`.

## Kết quả mong đợi
Mặt cầu đơn vị lưới `20×30` thỏa $X^2 + Y^2 + Z^2 = 1$ tại mọi nút lưới.

## Gợi ý 1
Tạo lưới hai tham số `[U, V] = meshgrid(u, v);`.

## Gợi ý 2
Tính `X = cos(V) .* cos(U); Y = cos(V) .* sin(U); Z = sin(V);` rồi gọi `mesh(X, Y, Z)`.

## Gợi ý 3
```matlab
u = linspace(0, 2*pi, 30);
v = linspace(-pi/2, pi/2, 20);
[U, V] = meshgrid(u, v);
X = cos(V) .* cos(U); Y = cos(V) .* sin(U); Z = sin(V);
mesh(X, Y, Z); xlabel('x'); ylabel('y'); zlabel('z'); title('Mat cau don vi');
```

## Lời giải
```matlab
u = linspace(0, 2*pi, 30);
v = linspace(-pi/2, pi/2, 20);
[U, V] = meshgrid(u, v);
X = cos(V) .* cos(U);
Y = cos(V) .* sin(U);
Z = sin(V);
mesh(X, Y, Z);
xlabel('x');
ylabel('y');
zlabel('z');
title('Mat cau don vi');
```

**Đáp án:** bài thi thực tế Đề 1 2024–2025. Dùng `meshgrid(u, v)` tạo cặp ma trận tham số `20×30` rồi truyền thẳng vào `mesh(X, Y, Z)`.
