---
slug: ck24-de1-do-thi-2d-3d
number: 122
title: "Đề 1 (2024–2025): Đường cong tham số 2D và mặt hyperboloid 3D"
topic: plot3d
level: 3
premium: true
source: "Cuối kỳ Đề 1 · 2024–2025"
tags: [subplot, plot, meshgrid, surf, parametric]
starter: |
  % Ô 1: vẽ x(t) = t + 10*sin(2*t), y(t) = t.^2 + 4*cos(5*t) trên [2*pi, 12*pi] nét đứt xanh dương dày 2
  % Ô 2: vẽ mặt r(u,v) = (sqrt(1+2*v^2)*cos(2*u), v, sqrt(1+2*v^2)*sin(2*u)) bằng surf
---

## Đề bài
Bài 4 — Đề thi cuối kỳ 2024–2025 (Đề 1), vẽ trong `subplot(1, 2, ...)`:

1. Ô 1: đường cong tham số với `t = linspace(2*pi, 12*pi, 300);`, $x(t) = t + 10\sin(2t)$, $y(t) = t^2 + 4\cos(5t)$, **nét đứt, màu xanh dương, độ rộng 2pt** (`'b--'`, `'LineWidth', 2`), bật lưới, có `xlabel`, `ylabel`, `title`.
2. Ô 2: mặt tham số 3D với `u = linspace(0, pi, 30);`, `v = linspace(-2, 2, 25);`, $r(u, v) = \bigl(\sqrt{1 + 2v^2}\cos(2u),\ v,\ \sqrt{1 + 2v^2}\sin(2u)\bigr)$ bằng `surf`, có `xlabel`, `ylabel`, `zlabel`, `title`.

## Kết quả mong đợi
1 figure có 2 ô subplot: ô 1 đường tham số 2D `'b--'`, ô 2 mặt hyperboloid 1 tầng kích thước `25×30`.

## Gợi ý 1
Ở ô 2, tạo `[U, V] = meshgrid(u, v);` và `R = sqrt(1 + 2 * V.^2);`.

## Gợi ý 2
Tính `X = R .* cos(2*U); Y = V; Z = R .* sin(2*U);` rồi vẽ bằng `surf(X, Y, Z)`.

## Gợi ý 3
```matlab
t = linspace(2*pi, 12*pi, 300);
subplot(1,2,1); plot(t + 10*sin(2*t), t.^2 + 4*cos(5*t), 'b--', 'LineWidth', 2); grid on; xlabel('x'); ylabel('y'); title('Duong tham so 2D');
u = linspace(0, pi, 30); v = linspace(-2, 2, 25); [U, V] = meshgrid(u, v);
R = sqrt(1 + 2*V.^2);
subplot(1,2,2); surf(R.*cos(2*U), V, R.*sin(2*U)); xlabel('x'); ylabel('y'); zlabel('z'); title('Mat hyperboloid 3D');
```

## Lời giải
```matlab
t = linspace(2*pi, 12*pi, 300);
subplot(1, 2, 1);
plot(t + 10 * sin(2 * t), t.^2 + 4 * cos(5 * t), 'b--', 'LineWidth', 2);
grid on; xlabel('x'); ylabel('y'); title('Duong tham so 2D');

u = linspace(0, pi, 30);
v = linspace(-2, 2, 25);
[U, V] = meshgrid(u, v);
R = sqrt(1 + 2 * V.^2);
X = R .* cos(2 * U);
Y = V;
Z = R .* sin(2 * U);
subplot(1, 2, 2);
surf(X, Y, Z);
xlabel('x'); ylabel('y'); zlabel('z'); title('Mat hyperboloid 3D');
```

**Đáp án:** mặt ở ô 2 thỏa $X^2 + Z^2 - 2Y^2 = 1$, là mặt hyperboloid một tầng tròn xoay quanh trục $Oy$.
