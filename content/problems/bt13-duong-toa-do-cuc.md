---
slug: bt13-duong-toa-do-cuc
number: 117
title: "Vẽ đường hoa hồng và đường hình tim từ tọa độ cực"
topic: plot2d
level: 2
source: "BT_13.pdf · Bài 6"
tags: [subplot, plot, polar, axis]
starter: |
  theta = linspace(0, 2*pi, 300);
  % Chuyển sang Descartes (x = r.*cos(theta), y = r.*sin(theta)) và vẽ 2 đường trong subplot(1,2,...)
---

## Đề bài
Với `theta = linspace(0, 2*pi, 300);`, chuyển hai đường cong tọa độ cực sau sang tọa độ Descartes ($x = r\cos\theta, y = r\sin\theta$) và vẽ trong `subplot(1, 2, ...)`:

1. Ô 1: hoa hồng 4 cánh $r_1 = \cos(2\theta)$, màu đỏ nét liền (`'r-'`), `axis equal`, bật lưới và đặt nhãn, tiêu đề.
2. Ô 2: hình tim (cardioid) $r_2 = 1 + \cos(\theta)$, màu xanh dương nét liền (`'b-'`), `axis equal`, bật lưới và đặt nhãn, tiêu đề.

## Kết quả mong đợi
1 figure có 2 ô subplot: ô 1 vẽ hoa hồng 4 cánh màu đỏ, ô 2 vẽ cardioid màu xanh dương.

## Gợi ý 1
Tính `r1 = cos(2*theta); x1 = r1 .* cos(theta); y1 = r1 .* sin(theta);`.

## Gợi ý 2
Tương tự cho `r2 = 1 + cos(theta);`. Nhớ gọi `axis equal` để hình không bị kéo dẹt.

## Gợi ý 3
```matlab
theta = linspace(0, 2*pi, 300);
r1 = cos(2*theta); subplot(1,2,1); plot(r1.*cos(theta), r1.*sin(theta), 'r-'); axis equal; grid on; xlabel('x'); ylabel('y'); title('r = cos(2*theta)');
r2 = 1 + cos(theta); subplot(1,2,2); plot(r2.*cos(theta), r2.*sin(theta), 'b-'); axis equal; grid on; xlabel('x'); ylabel('y'); title('r = 1 + cos(theta)');
```

## Lời giải
```matlab
theta = linspace(0, 2*pi, 300);

r1 = cos(2 * theta);
subplot(1, 2, 1);
plot(r1 .* cos(theta), r1 .* sin(theta), 'r-');
axis equal; grid on; xlabel('x'); ylabel('y'); title('Hoa hong r = cos(2*theta)');

r2 = 1 + cos(theta);
subplot(1, 2, 2);
plot(r2 .* cos(theta), r2 .* sin(theta), 'b-');
axis equal; grid on; xlabel('x'); ylabel('y'); title('Cardioid r = 1 + cos(theta)');
```

**Đáp án:** chuyển $x = r\cos\theta, y = r\sin\theta$ cho phép vẽ mọi đường cực trực tiếp bằng `plot`.
