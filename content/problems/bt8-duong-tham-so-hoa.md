---
slug: bt8-duong-tham-so-hoa
number: 94
title: "Vẽ đường cong tham số 2D hình hoa 11 cánh"
topic: plot2d
level: 2
source: "BT_8.pdf · Bài 7"
tags: [plot, parametric, axis, cos, sin]
starter: |
  t = linspace(0, 2*pi, 400);
  % Tính x, y và vẽ đường tham số bằng plot kèm axis equal
---

## Đề bài
Với tham số `t = linspace(0, 2*pi, 400);`, tính tọa độ đường cong tham số hình hoa:

$$x(t) = (4 + 3\cos(11t))\cos(t), \qquad y(t) = (4 + 3\cos(11t))\sin(t)$$

Vẽ đường cong bằng `plot(x, y, 'm-')`, gọi `axis equal`, bật `grid on` và đặt đủ `xlabel`, `ylabel`, `title`.

## Kết quả mong đợi
Các vector `x, y` dài 400 phần tử; đồ thị đường hoa 11 cánh màu tím (`'m-'`) cân xứng nhờ `axis equal`.

## Gợi ý 1
Nhân từng phần tử `(4 + 3*cos(11*t)) .* cos(t)` và `.* sin(t)`.

## Gợi ý 2
Dùng `plot(x, y, 'm-'); axis equal; grid on;`.

## Gợi ý 3
```matlab
t = linspace(0, 2*pi, 400);
x = (4 + 3*cos(11*t)) .* cos(t);
y = (4 + 3*cos(11*t)) .* sin(t);
plot(x, y, 'm-'); axis equal; grid on; xlabel('x'); ylabel('y'); title('Duong tham so hoa 11 canh');
```

## Lời giải
```matlab
t = linspace(0, 2*pi, 400);
x = (4 + 3 * cos(11 * t)) .* cos(t);
y = (4 + 3 * cos(11 * t)) .* sin(t);
plot(x, y, 'm-');
axis equal;
grid on;
xlabel('x');
ylabel('y');
title('Duong tham so hoa 11 canh');
```

**Đáp án:** `x, y` tạo thành đường cong khép kín 11 cánh dao động giữa bán kính `1` và `7`.
