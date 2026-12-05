---
slug: bt13-bon-kieu-axis-elip
number: 118
title: "Vẽ elip với 4 chế độ axis trong subplot 2x2"
topic: plot2d
level: 2
source: "BT_13.pdf · Bài 8"
tags: [subplot, plot, axis, legend]
starter: |
  t = linspace(0, 2*pi, 200);
  % Elip x^2/4 + y^2/9 = 1 -> x = 2*cos(t), y = 3*sin(t)
  % Vẽ trên 4 ô subplot(2,2,1..4) với axis tight, square, normal, equal
---

## Đề bài
Vẽ hình elip $\frac{x^2}{4} + \frac{y^2}{9} = 1$ (tham số $x = 2\cos t, y = 3\sin t$ với $t \in [0, 2\pi]$) trên 4 ô `subplot(2, 2, 1..4)` ứng với 4 chế độ `axis` và 4 kiểu nét/màu khác nhau:

1. Ô 1: `'r-'` và `axis tight`
2. Ô 2: `'b--'` và `axis square`
3. Ô 3: `'g-.'` và `axis normal`
4. Ô 4: `'k:'` và `axis equal`

Mỗi ô có `title`, `xlabel`, `ylabel`, `legend` và `grid on`.

## Kết quả mong đợi
1 figure có 4 ô subplot vẽ cùng hình elip theo 4 màu `r, b, g, k` và 4 kiểu nét `-, --, -., :`.

## Gợi ý 1
Tính trước `x = 2 * cos(t); y = 3 * sin(t);` rồi vẽ ở cả 4 ô subplot.

## Gợi ý 2
Gọi lần lượt `axis tight`, `axis square`, `axis normal`, `axis equal` tương ứng ở 4 ô.

## Gợi ý 3
```matlab
t = linspace(0, 2*pi, 200);
x = 2*cos(t); y = 3*sin(t);
subplot(2,2,1); plot(x,y,'r-'); axis tight; grid on; xlabel('x'); ylabel('y'); title('axis tight'); legend('Elip');
...
```

## Lời giải
```matlab
t = linspace(0, 2*pi, 200);
x = 2 * cos(t);
y = 3 * sin(t);

subplot(2, 2, 1);
plot(x, y, 'r-'); axis tight; grid on; xlabel('x'); ylabel('y'); title('axis tight'); legend('Elip');

subplot(2, 2, 2);
plot(x, y, 'b--'); axis square; grid on; xlabel('x'); ylabel('y'); title('axis square'); legend('Elip');

subplot(2, 2, 3);
plot(x, y, 'g-.'); axis normal; grid on; xlabel('x'); ylabel('y'); title('axis normal'); legend('Elip');

subplot(2, 2, 4);
plot(x, y, 'k:'); axis equal; grid on; xlabel('x'); ylabel('y'); title('axis equal'); legend('Elip');
```

**Đáp án:** so sánh trực quan 4 chế độ `axis` trên cùng một hình elip trục ngang `2`, trục dọc `3`.
