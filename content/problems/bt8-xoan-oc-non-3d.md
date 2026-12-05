---
slug: bt8-xoan-oc-non-3d
number: 96
title: "Vẽ đường xoắn ốc hình nón 3D bằng plot3"
topic: plot3d
level: 2
source: "BT_8.pdf · Bài 8"
tags: [plot3, sqrt, dot-operator, plot3d]
starter: |
  t = linspace(0, 6*pi, 200);
  % Tính x = sqrt(t).*sin(2*t), y = sqrt(t).*cos(2*t), z = 0.5*t và vẽ bằng plot3
---

## Đề bài
Với `t = linspace(0, 6*pi, 200);`, tính tọa độ đường xoắn ốc nón 3D:

$$x = \sqrt{t}\sin(2t), \qquad y = \sqrt{t}\cos(2t), \qquad z = 0.5t$$

Vẽ đường cong bằng `plot3(x, y, z, 'b-')`, bật `grid on` và gắn đủ `xlabel`, `ylabel`, `zlabel`, `title`.

## Kết quả mong đợi
Các vector `x, y, z` dài 200 phần tử; đường xoắn ốc mở rộng dần theo $\sqrt{t}$ vẽ màu xanh dương nét liền.

## Gợi ý 1
Dùng toán tử nhân từng phần tử `.*` giữa `sqrt(t)` và `sin(2*t)`, `cos(2*t)`.

## Gợi ý 2
Gọi `plot3(x, y, z, 'b-'); grid on;`.

## Gợi ý 3
```matlab
t = linspace(0, 6*pi, 200);
x = sqrt(t) .* sin(2*t); y = sqrt(t) .* cos(2*t); z = 0.5 * t;
plot3(x, y, z, 'b-'); grid on; xlabel('x'); ylabel('y'); zlabel('z'); title('Xoan oc non 3D');
```

## Lời giải
```matlab
t = linspace(0, 6*pi, 200);
x = sqrt(t) .* sin(2 * t);
y = sqrt(t) .* cos(2 * t);
z = 0.5 * t;
plot3(x, y, z, 'b-');
grid on;
xlabel('x');
ylabel('y');
zlabel('z');
title('Duong xoan oc non 3D');
```

**Đáp án:** bán kính hình chiếu trên mặt phẳng $Oxy$ tăng theo $\sqrt{x^2 + y^2} = \sqrt{t}$, tạo hình xoắn ốc paraboloid mở lên trên.
