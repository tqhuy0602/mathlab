---
slug: bt12-da-thuc-legendre
number: 112
title: "Tính và vẽ 6 đa thức Legendre bằng công thức truy hồi"
topic: plot2d
level: 3
premium: true
source: "BT_12.pdf · Bài 1 · Sheet Ch.2 Bài 13"
tags: [for, matrix, plot, legend, legendre]
starter: |
  x = linspace(-1, 1, 100);
  % Tính ma trận P kích thước 6x100 chứa P0(x)..P5(x) và vẽ tất cả trên cùng đồ thị
  P = zeros(6, 100);
---

## Đề bài
Đa thức Legendre $P_n(x)$ được định nghĩa truy hồi:

$$P_0(x) = 1, \quad P_1(x) = x, \quad (n + 1)P_{n+1}(x) = (2n + 1)x P_n(x) - n P_{n-1}(x)$$

Trên lưới `x = linspace(-1, 1, 100);`, tạo ma trận `P` kích thước `6×100` mà dòng `k + 1` chứa giá trị của $P_k(x)$ ($k = 0, 1, 2, 3, 4, 5$). Sau đó vẽ cả 6 đa thức trên cùng một hệ trục bằng `hold on`, bật lưới và đặt `xlabel`, `ylabel`, `title`, `legend`.

## Kết quả mong đợi
Ma trận `P` kích thước `6×100` (tại $x = 1$, mọi $P_k(1) = 1$) và đồ thị gồm 6 đường có chú giải.

## Gợi ý 1
Gán `P(1, :) = ones(size(x)); P(2, :) = x;`.

## Gợi ý 2
Với `n = 1:4`, dòng `P(n + 2, :) = ((2*n + 1) * x .* P(n + 1, :) - n * P(n, :)) / (n + 1);`.

## Gợi ý 3
```matlab
x = linspace(-1, 1, 100);
P = zeros(6, 100);
P(1, :) = ones(size(x)); P(2, :) = x;
for n = 1:4
    P(n + 2, :) = ((2*n + 1) * x .* P(n + 1, :) - n * P(n, :)) / (n + 1);
end
plot(x, P(1, :)); hold on;
for k = 2:6, plot(x, P(k, :)); end
grid on; xlabel('x'); ylabel('P_n(x)'); title('Da thuc Legendre'); legend('P0','P1','P2','P3','P4','P5');
```

## Lời giải
```matlab
x = linspace(-1, 1, 100);
P = zeros(6, 100);
P(1, :) = ones(size(x));
P(2, :) = x;
for n = 1:4
    P(n + 2, :) = ((2*n + 1) * x .* P(n + 1, :) - n * P(n, :)) / (n + 1);
end

plot(x, P(1, :));
hold on;
for k = 2:6
    plot(x, P(k, :));
end
grid on;
xlabel('x');
ylabel('P_n(x)');
title('6 da thuc Legendre dau tien');
legend('P0', 'P1', 'P2', 'P3', 'P4', 'P5');
```

**Đáp án:** $P_2 = \frac{3x^2-1}{2}$, $P_3 = \frac{5x^3-3x}{2}$, $P_4 = \frac{35x^4-30x^2+3}{8}$, $P_5 = \frac{63x^5-70x^3+15x}{8}$. Tất cả đều đi qua $(1, 1)$.
