---
slug: bt8-hai-mat-tru-giao-nhau
number: 98
title: "Vẽ hai mặt trụ vuông góc giao nhau trên cùng đồ thị"
topic: plot3d
level: 3
premium: true
source: "BT_8.pdf · Bài 11 · Mẫu đề 2021"
tags: [meshgrid, mesh, hold, plot3d]
starter: |
  % Vẽ đồng thời hai mặt trụ giao nhau trên u in [0, 2*pi] (25 điểm), v in [-2, 2] (20 điểm)
---

## Đề bài
Với `u = linspace(0, 2*pi, 25);` và `v = linspace(-2, 2, 20);`, vẽ đồng thời hai mặt trụ giao nhau trên cùng một hệ trục bằng `mesh` và `hold on`:

1. Trụ 1 (dọc trục $Oz$): $X_1 = \cos u,\ Y_1 = \sin u,\ Z_1 = v$.
2. Trụ 2 (dọc trục $Oy$): $X_2 = 0.5\cos u,\ Y_2 = v,\ Z_2 = 0.5\sin u$.

Thêm đầy đủ `xlabel`, `ylabel`, `zlabel`, `title`.

## Kết quả mong đợi
1 figure chứa đồng thời 2 mặt lưới `20×25` vuông góc nhau.

## Gợi ý 1
Dùng chung một lưới `[U, V] = meshgrid(u, v);` cho cả hai mặt trụ.

## Gợi ý 2
Gọi `mesh(X1, Y1, Z1); hold on; mesh(X2, Y2, Z2);`.

## Gợi ý 3
```matlab
u = linspace(0, 2*pi, 25); v = linspace(-2, 2, 20);
[U, V] = meshgrid(u, v);
mesh(cos(U), sin(U), V); hold on;
mesh(0.5*cos(U), V, 0.5*sin(U));
xlabel('x'); ylabel('y'); zlabel('z'); title('Hai mat tru giao nhau');
```

## Lời giải
```matlab
u = linspace(0, 2*pi, 25);
v = linspace(-2, 2, 20);
[U, V] = meshgrid(u, v);
X1 = cos(U); Y1 = sin(U); Z1 = V;
X2 = 0.5 * cos(U); Y2 = V; Z2 = 0.5 * sin(U);
mesh(X1, Y1, Z1);
hold on;
mesh(X2, Y2, Z2);
xlabel('x');
ylabel('y');
zlabel('z');
title('Hai mat tru giao nhau');
```

**Đáp án:** câu 3b của Đề thi thử 2021–2022. `hold on` giữ mặt trụ thứ nhất khi vẽ chồng mặt trụ thứ hai.
