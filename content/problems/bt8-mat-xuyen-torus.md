---
slug: bt8-mat-xuyen-torus
number: 97
title: "Vẽ mặt xuyến (Torus) tham số bằng mesh"
topic: plot3d
level: 3
premium: true
source: "BT_8.pdf · Bài 10 · Mẫu đề 2021"
tags: [meshgrid, mesh, parametric, plot3d]
starter: |
  % Tạo lưới u, v trên [0, 2*pi] (30 điểm mỗi chiều) và vẽ mặt xuyến bằng mesh
---

## Đề bài
Vẽ mặt xuyến (Torus) theo phương trình tham số trên `u = linspace(0, 2*pi, 30);` và `v = linspace(0, 2*pi, 30);`:

$$x(u, v) = (1 + 0.5\cos v)\cos u, \quad y(u, v) = (1 + 0.5\cos v)\sin u, \quad z(u, v) = 0.5\sin v$$

Dùng `meshgrid(u, v)` và `mesh(X, Y, Z)`, thêm `xlabel`, `ylabel`, `zlabel`, `title`.

## Kết quả mong đợi
Mặt xuyến lưới `30×30` bán kính lớn `1`, bán kính ống `0.5`, vẽ bằng `mesh`.

## Gợi ý 1
Tạo `[U, V] = meshgrid(u, v);`, rồi dùng `.*` khi nhân `(1 + 0.5*cos(V))` với `cos(U)` và `sin(U)`.

## Gợi ý 2
Hoàn thiện bằng `mesh(X, Y, Z); xlabel('x'); ylabel('y'); zlabel('z'); title('Mat xuyen Torus');`.

## Gợi ý 3
```matlab
u = linspace(0, 2*pi, 30); v = linspace(0, 2*pi, 30);
[U, V] = meshgrid(u, v);
X = (1 + 0.5*cos(V)) .* cos(U);
Y = (1 + 0.5*cos(V)) .* sin(U);
Z = 0.5 * sin(V);
mesh(X, Y, Z); xlabel('x'); ylabel('y'); zlabel('z'); title('Mat xuyen Torus');
```

## Lời giải
```matlab
u = linspace(0, 2*pi, 30);
v = linspace(0, 2*pi, 30);
[U, V] = meshgrid(u, v);
X = (1 + 0.5 * cos(V)) .* cos(U);
Y = (1 + 0.5 * cos(V)) .* sin(U);
Z = 0.5 * sin(V);
mesh(X, Y, Z);
xlabel('x');
ylabel('y');
zlabel('z');
title('Mat xuyen Torus');
```

**Đáp án:** câu 3a của Đề thi thử 2021–2022. Lưới `30×30` vừa đủ mượt vừa tính tức thời.
