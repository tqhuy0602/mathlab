---
slug: ck-de2-ve-ba-ham-hold
number: 127
title: "Đề 2 lần 2: Vẽ ba đồ thị trên cùng hệ trục với hold on"
topic: plot2d
level: 2
source: "Đề kiểm tra lần 2 · Đề 2"
tags: [plot, hold, legend, dot-operator]
starter: |
  x = linspace(-3, 3, 120);
  % Vẽ y1 = x.^2 ('r-'), y2 = -3*x + 1 ('b--'), y3 = x./(x.^2 + 1) ('g-.') trên cùng trục
---

## Đề bài
Câu 1a — Đề kiểm tra quá trình lần 2 (Đề 2): trên đoạn `x = linspace(-3, 3, 120);`, vẽ đồng thời 3 hàm số trên cùng một đồ thị bằng `hold on`:

1. $y_1 = x^2$ (màu đỏ nét liền `'r-'`)
2. $y_2 = -3x + 1$ (màu xanh dương nét đứt `'b--'`)
3. $y_3 = \frac{x}{x^2 + 1}$ (màu xanh lá nét gạch chấm `'g-.'`)

Bật lưới `grid on` và gắn đủ `xlabel`, `ylabel`, `title`, `legend`.

## Kết quả mong đợi
1 figure có 3 đường theo đúng màu `r, b, g` và nét `-, --, -.`, có lưới, nhãn và chú giải.

## Gợi ý 1
Dùng toán tử từng phần tử `x.^2` và `x ./ (x.^2 + 1)`.

## Gợi ý 2
Gọi `hold on` sau đường đầu tiên rồi vẽ hai đường còn lại.

## Gợi ý 3
```matlab
x = linspace(-3, 3, 120);
plot(x, x.^2, 'r-'); hold on;
plot(x, -3*x + 1, 'b--');
plot(x, x ./ (x.^2 + 1), 'g-.');
grid on; xlabel('x'); ylabel('y'); title('Ba do thi tren [-3, 3]'); legend('y1', 'y2', 'y3');
```

## Lời giải
```matlab
x = linspace(-3, 3, 120);
y1 = x.^2;
y2 = -3 * x + 1;
y3 = x ./ (x.^2 + 1);
plot(x, y1, 'r-');
hold on;
plot(x, y2, 'b--');
plot(x, y3, 'g-.');
grid on;
xlabel('x');
ylabel('y');
title('Do thi y1, y2, y3 tren [-3, 3]');
legend('x^2', '-3x+1', 'x/(x^2+1)');
```

**Đáp án:** 3 đường vẽ chồng trên cùng axes kèm chú giải đầy đủ.
