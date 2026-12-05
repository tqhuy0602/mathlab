---
slug: bt7-subplot-bon-ham
number: 88
title: "Vẽ 4 hàm sơ cấp trong khung lưới subplot 2x2"
topic: plot2d
level: 2
source: "BT_7.pdf · Bài 6"
tags: [subplot, plot, exp, log, sin, cos]
starter: |
  x = linspace(0.1, 4, 100);
  % Dùng subplot(2, 2, 1..4) vẽ exp(x), log(x), sin(x), cos(x)
---

## Đề bài
Trên đoạn `x = linspace(0.1, 4, 100);`, chia cửa sổ figure thành lưới `2×2` bằng `subplot` để vẽ 4 hàm số:

1. Ô 1: $e^x$ (màu đỏ nét liền `'r-'`)
2. Ô 2: $\ln(x)$ (màu xanh dương nét liền `'b-'`)
3. Ô 3: $\sin(x)$ (màu xanh lá nét đứt `'g--'`)
4. Ô 4: $\cos(x)$ (màu đen nét gạch chấm `'k-.'`)

Mỗi ô đều có `xlabel`, `ylabel`, `title` và bật lưới `grid on`.

## Kết quả mong đợi
1 figure có 4 ô subplot, 4 đường theo đúng màu `r, b, g, k` và nét `-, -, --, -.`.

## Gợi ý 1
Gọi lần lượt `subplot(2, 2, 1)`, `subplot(2, 2, 2)`, `subplot(2, 2, 3)`, `subplot(2, 2, 4)`.

## Gợi ý 2
Nhớ hàm $\ln(x)$ trong MATLAB là `log(x)`.

## Gợi ý 3
```matlab
x = linspace(0.1, 4, 100);
subplot(2, 2, 1); plot(x, exp(x), 'r-'); grid on; xlabel('x'); ylabel('y'); title('exp(x)');
subplot(2, 2, 2); plot(x, log(x), 'b-'); grid on; xlabel('x'); ylabel('y'); title('ln(x)');
subplot(2, 2, 3); plot(x, sin(x), 'g--'); grid on; xlabel('x'); ylabel('y'); title('sin(x)');
subplot(2, 2, 4); plot(x, cos(x), 'k-.'); grid on; xlabel('x'); ylabel('y'); title('cos(x)');
```

## Lời giải
```matlab
x = linspace(0.1, 4, 100);

subplot(2, 2, 1);
plot(x, exp(x), 'r-');
grid on; xlabel('x'); ylabel('y'); title('exp(x)');

subplot(2, 2, 2);
plot(x, log(x), 'b-');
grid on; xlabel('x'); ylabel('y'); title('ln(x)');

subplot(2, 2, 3);
plot(x, sin(x), 'g--');
grid on; xlabel('x'); ylabel('y'); title('sin(x)');

subplot(2, 2, 4);
plot(x, cos(x), 'k-.');
grid on; xlabel('x'); ylabel('y'); title('cos(x)');
```

**Đáp án:** 1 figure gồm 4 ô subplot 2×2 hiển thị 4 hàm cơ bản với đúng màu sắc, kiểu nét và nhãn trục.
