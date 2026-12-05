---
slug: bt7-ve-ham-mu-marker
number: 85
title: "Vẽ hàm mũ với nét gạch chấm và dấu tam giác"
topic: plot2d
level: 1
source: "BT_7.pdf · Bài 2"
tags: [plot, exp, linestyle, marker]
starter: |
  x = linspace(0.1, 2, 40);
  % Vẽ y = exp(x.^2) bằng nét gạch chấm, màu xanh dương, dấu tam giác hướng lên
---

## Đề bài
Trên đoạn $x \in [0.1, 2]$ với 40 điểm (`x = linspace(0.1, 2, 40);`), vẽ đồ thị hàm số $y = e^{x^2}$ với:

- Kiểu đường **nét gạch chấm** (`'-.'`), **màu xanh dương** (`'b'`), dấu đánh dấu là **tam giác hướng lên** (`'^'`).
- Bật lưới `grid on` và chú thích đầy đủ `xlabel`, `ylabel`, `title`, `legend`.

## Kết quả mong đợi
1 figure có 1 đường màu xanh dương nét gạch chấm `'b-.^'`, bật lưới và đủ nhãn, chú giải.

## Gợi ý 1
Chuỗi định dạng cho màu xanh dương, nét gạch chấm, tam giác lên là `'b-.^'`.

## Gợi ý 2
Nhớ dùng `exp(x.^2)` với toán tử lũy thừa từng phần tử `.^`.

## Gợi ý 3
```matlab
x = linspace(0.1, 2, 40);
y = exp(x.^2);
plot(x, y, 'b-.^');
grid on; xlabel('x'); ylabel('y'); title('Do thi y = exp(x^2)'); legend('exp(x^2)');
```

## Lời giải
```matlab
x = linspace(0.1, 2, 40);
y = exp(x.^2);
plot(x, y, 'b-.^');
grid on;
xlabel('x');
ylabel('y');
title('Do thi ham y = exp(x^2)');
legend('exp(x^2)');
```

**Đáp án:** đồ thị hàm $e^{x^2}$ định dạng `'b-.^'`, đầy đủ `xlabel`, `ylabel`, `title`, `legend`, `grid on`.
