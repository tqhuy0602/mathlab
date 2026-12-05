---
slug: bt7-mat-3d-da-thuc
number: 89
title: "Vẽ mặt 3D đa thức hai biến bằng surf và meshc"
topic: plot3d
level: 2
source: "BT_7.pdf · Bài 7"
tags: [meshgrid, surf, meshc, subplot]
starter: |
  % Tạo lưới [-2, 2] x [-2, 2] bước 0.25 và vẽ Z = 3*X - X.^3 - 2*Y.^2 + Y.^4
---

## Đề bài
Tạo lưới tọa độ vuông trên $[-2, 2] \times [-2, 2]$ với bước `0.25` bằng `meshgrid`, tính mặt đa thức hai biến:

$$Z = 3X - X^3 - 2Y^2 + Y^4$$

Chia figure thành `subplot(1, 2, ...)`:
1. Ô 1: vẽ bằng `surf(X, Y, Z)` kèm `xlabel`, `ylabel`, `zlabel`, `title`.
2. Ô 2: vẽ bằng `meshc(X, Y, Z)` kèm `xlabel`, `ylabel`, `zlabel`, `title`.

## Kết quả mong đợi
1 figure có 2 ô subplot 3D hiển thị cùng mặt $Z$ kích thước `17×17` theo kiểu `surf` và `meshc`.

## Gợi ý 1
Dùng `[X, Y] = meshgrid(-2:0.25:2, -2:0.25:2);` và `Z = 3*X - X.^3 - 2*Y.^2 + Y.^4;`.

## Gợi ý 2
Gọi `subplot(1, 2, 1); surf(X, Y, Z);` rồi `subplot(1, 2, 2); meshc(X, Y, Z);`.

## Gợi ý 3
```matlab
[X, Y] = meshgrid(-2:0.25:2, -2:0.25:2);
Z = 3*X - X.^3 - 2*Y.^2 + Y.^4;
subplot(1, 2, 1); surf(X, Y, Z); xlabel('x'); ylabel('y'); zlabel('z'); title('surf');
subplot(1, 2, 2); meshc(X, Y, Z); xlabel('x'); ylabel('y'); zlabel('z'); title('meshc');
```

## Lời giải
```matlab
[X, Y] = meshgrid(-2:0.25:2, -2:0.25:2);
Z = 3 * X - X.^3 - 2 * Y.^2 + Y.^4;

subplot(1, 2, 1);
surf(X, Y, Z);
xlabel('x'); ylabel('y'); zlabel('z'); title('surf');

subplot(1, 2, 2);
meshc(X, Y, Z);
xlabel('x'); ylabel('y'); zlabel('z'); title('meshc');
```

**Đáp án:** hai mặt 3D trên lưới `17×17`, ô trái tô mặt (`surf`), ô phải lưới kèm đường đồng mức đáy (`meshc`).
