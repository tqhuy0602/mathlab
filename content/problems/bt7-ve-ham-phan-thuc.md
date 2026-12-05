---
slug: bt7-ve-ham-phan-thuc
number: 86
title: "Vẽ đồ thị hàm phân thức với thuộc tính LineWidth và Marker"
topic: plot2d
level: 2
source: "BT_7.pdf · Bài 3"
tags: [plot, dot-operator, linestyle, linewidth]
starter: |
  x = linspace(-5, 5, 100);
  % Tính f(x) = x ./ (1 + x.^4) và vẽ nét gạch chấm, màu đỏ, LineWidth 2, marker tròn
---

## Đề bài
Vẽ đồ thị hàm số sau trên đoạn $[-5, 5]$ (100 điểm):

$$f(x) = \frac{x}{1 + x^4}$$

với **nét gạch chấm** (`'-.'`), **màu đỏ** (`'r'`), **dấu tròn** (`'o'`), độ rộng nét `'LineWidth', 2`, bật lưới và đầy đủ `xlabel`, `ylabel`, `title`, `legend`.

## Kết quả mong đợi
1 figure, 1 đường màu đỏ nét gạch chấm `'r-.o'` độ dày `2`, đủ nhãn và chú giải.

## Gợi ý 1
Dùng `y = x ./ (1 + x.^4);` để chia và lũy thừa từng phần tử.

## Gợi ý 2
Truyền cặp thuộc tính `plot(x, y, 'r-.o', 'LineWidth', 2)`.

## Gợi ý 3
```matlab
x = linspace(-5, 5, 100);
y = x ./ (1 + x.^4);
plot(x, y, 'r-.o', 'LineWidth', 2);
grid on; xlabel('x'); ylabel('f(x)'); title('Do thi f(x) = x/(1+x^4)'); legend('f(x)');
```

## Lời giải
```matlab
x = linspace(-5, 5, 100);
y = x ./ (1 + x.^4);
plot(x, y, 'r-.o', 'LineWidth', 2);
grid on;
xlabel('x');
ylabel('f(x)');
title('Do thi f(x) = x / (1 + x^4)');
legend('f(x)');
```

**Đáp án:** đồ thị hàm lẻ đối xứng qua gốc tọa độ, đạt cực trị tại $x = \pm 3^{-1/4}$.
