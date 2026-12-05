---
slug: bt7-subplot-2d-3d-gauss
number: 90
title: "Kết hợp đồ thị Gauss 2D và mặt Gauss 3D trong subplot"
topic: plot3d
level: 2
source: "BT_7.pdf · Bài 8"
tags: [subplot, plot, meshgrid, surf, exp]
starter: |
  % Ô 1: vẽ f(x) = exp(-x.^2) trên [-3, 3]
  % Ô 2: vẽ f(x,y) = exp(-(X.^2 + Y.^2)) trên [-3, 3]^2 bước 0.25 bằng surf
---

## Đề bài
Dùng `subplot(1, 2, ...)` vẽ hai đồ thị hàm Gauss trên cùng một figure:

1. Ô 1: hàm 1 biến $f(x) = e^{-x^2}$ trên `x = linspace(-3, 3, 100);` bằng `plot`, bật lưới, có `xlabel`, `ylabel`, `title`.
2. Ô 2: mặt 2 biến $Z = e^{-(X^2 + Y^2)}$ trên lưới `meshgrid(-3:0.25:3, -3:0.25:3)` bằng `surf`, có `xlabel`, `ylabel`, `zlabel`, `title`.

## Kết quả mong đợi
1 figure có 2 ô subplot: ô 1 là đường chuông Gauss 2D, ô 2 là mặt chuông Gauss 3D kích thước `25×25`.

## Gợi ý 1
Nhớ dấu âm ngoài tổng: `-(X.^2 + Y.^2)` chứ không phải `-X.^2 + Y.^2`.

## Gợi ý 2
Gọi `subplot(1, 2, 1)` cho `plot` và `subplot(1, 2, 2)` cho `surf`.

## Gợi ý 3
```matlab
x = linspace(-3, 3, 100);
subplot(1, 2, 1); plot(x, exp(-x.^2), 'b-'); grid on; xlabel('x'); ylabel('f(x)'); title('Gauss 2D');
[X, Y] = meshgrid(-3:0.25:3, -3:0.25:3);
Z = exp(-(X.^2 + Y.^2));
subplot(1, 2, 2); surf(X, Y, Z); xlabel('x'); ylabel('y'); zlabel('z'); title('Gauss 3D');
```

## Lời giải
```matlab
x = linspace(-3, 3, 100);
subplot(1, 2, 1);
plot(x, exp(-x.^2), 'b-');
grid on; xlabel('x'); ylabel('f(x)'); title('Ham Gauss 2D');

[X, Y] = meshgrid(-3:0.25:3, -3:0.25:3);
Z = exp(-(X.^2 + Y.^2));
subplot(1, 2, 2);
surf(X, Y, Z);
xlabel('x'); ylabel('y'); zlabel('z'); title('Mat Gauss 3D');
```

**Đáp án:** đường cong và mặt chuông Gauss đạt cực đại bằng `1` tại gốc tọa độ và tắt dần về `0` ra xa.
