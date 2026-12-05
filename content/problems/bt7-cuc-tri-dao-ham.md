---
slug: bt7-cuc-tri-dao-ham
number: 87
title: "Vẽ hàm số bậc 3 cùng đạo hàm cấp 1 và cấp 2"
topic: plot2d
level: 2
source: "BT_7.pdf · Bài 5"
tags: [plot, hold, legend]
starter: |
  x = linspace(-3, 3, 120);
  % Vẽ y = x^3 - 3x ('b-'), y' = 3x^2 - 3 ('r--'), y'' = 6x ('g-.') trên cùng trục
---

## Đề bài
Trên đoạn $[-3, 3]$ (`x = linspace(-3, 3, 120);`), vẽ đồng thời 3 đồ thị trên cùng một hệ trục bằng `hold on`:

1. $y = x^3 - 3x$: màu xanh dương nét liền (`'b-'`).
2. $y' = 3x^2 - 3$: màu đỏ nét đứt (`'r--'`).
3. $y'' = 6x$: màu xanh lá nét gạch chấm (`'g-.'`).

Bật lưới `grid on` và đặt đủ `xlabel`, `ylabel`, `title`, `legend`.

## Kết quả mong đợi
1 figure có 3 đường theo đúng màu `b, r, g` và nét `-, --, -.`, có chú giải và lưới.

## Gợi ý 1
Tính `y = x.^3 - 3*x; dy = 3*x.^2 - 3; d2y = 6*x;`.

## Gợi ý 2
Vẽ đường đầu rồi bật `hold on`, vẽ tiếp hai đường sau và gọi `legend('y', 'y''', 'y''''')`.

## Gợi ý 3
```matlab
x = linspace(-3, 3, 120);
y = x.^3 - 3*x; dy = 3*x.^2 - 3; d2y = 6*x;
plot(x, y, 'b-'); hold on;
plot(x, dy, 'r--');
plot(x, d2y, 'g-.');
grid on; xlabel('x'); ylabel('Gia tri'); title('Ham so va dao ham'); legend('y', 'dy', 'd2y');
```

## Lời giải
```matlab
x = linspace(-3, 3, 120);
y = x.^3 - 3 * x;
dy = 3 * x.^2 - 3;
d2y = 6 * x;
plot(x, y, 'b-');
hold on;
plot(x, dy, 'r--');
plot(x, d2y, 'g-.');
grid on;
xlabel('x');
ylabel('Gia tri');
title('Do thi y = x^3 - 3x va cac dao ham');
legend('y', 'y''', 'y''''');
```

**Đáp án:** tại $x = \pm 1$, đường đạo hàm `dy` cắt trục hoành đúng tại hai điểm cực trị $( -1, 2 )$ và $( 1, -2 )$ của `y`.
