---
slug: ve-hai-duong-hold
number: 18
title: Vẽ hai đường trên cùng hệ trục với hold on
topic: plot2d
level: 2
source: "Đề 1 · 2021–2022"
tags: [plot, hold, legend, linestyle]
starter: |
  x = linspace(0, 2*pi, 100);
  % Vẽ sin(x) màu đỏ nét liền và cos(x) màu xanh dương nét đứt trên cùng trục
---

## Đề bài
Trên cùng một hệ trục tọa độ, vẽ đồng thời hai đồ thị trên đoạn $[0, 2\pi]$:

1. Đường thứ nhất: $y_1 = \sin(x)$, **màu đỏ, nét liền** (`'r-'`).
2. Đường thứ hai: $y_2 = \cos(x)$, **màu xanh dương, nét đứt** (`'b--'`).

Yêu cầu dùng `hold on` để giữ đường thứ nhất, thêm chú giải `legend`, bật lưới `grid on`, và đặt đủ `xlabel`, `ylabel`, `title`.

## Kết quả mong đợi
Một figure duy nhất có 2 đường (`'r-'` và `'b--'`), có chú giải `legend`, lưới và nhãn trục đầy đủ.

## Gợi ý 1
Nếu gọi `plot` hai lần liên tiếp mà không có `hold on`, lần vẽ thứ hai sẽ xóa mất đường thứ nhất.

## Gợi ý 2
Dùng `plot(x, sin(x), 'r-')`, `hold on`, `plot(x, cos(x), 'b--')`, `legend('sin(x)', 'cos(x)')`.

## Gợi ý 3
```matlab
x = linspace(0, 2*pi, 100);
plot(x, sin(x), 'r-');
hold on;
plot(x, cos(x), '...');
grid on;
xlabel('x');
ylabel('y');
title('Do thi sin(x) va cos(x)');
legend('sin(x)', 'cos(x)');
```

## Lời giải
```matlab
x = linspace(0, 2*pi, 100);
plot(x, sin(x), 'r-');
hold on;
plot(x, cos(x), 'b--');
grid on;
xlabel('x');
ylabel('y');
title('Do thi sin(x) va cos(x)');
legend('sin(x)', 'cos(x)');
```

**Đáp án:** 1 figure, 2 đường theo đúng thứ tự: đường 1 màu đỏ nét liền (`'r-'`), đường 2 màu xanh dương nét đứt (`'b--'`), có `legend`, `grid`, `xlabel`, `ylabel`, `title`.

- Dòng 2–4: bật `hold on` sau lệnh `plot` đầu tiên để đường `cos(x)` được vẽ chồng lên cùng axes.
- Dòng 5–9: hoàn thiện lưới, nhãn trục, tiêu đề và chú giải.

**Lỗi hay gặp:**
- Quên `hold on`, dẫn đến figure chỉ còn 1 đường `cos(x)`.
- Nhầm thứ tự hai đường hoặc viết nhầm nét đứt `'--'` thành nét chấm `':'`.
