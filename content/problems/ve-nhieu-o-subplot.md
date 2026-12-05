---
slug: ve-nhieu-o-subplot
number: 20
title: Chia lưới đồ thị với subplot
topic: plot2d
level: 3
source: "Đề 3 · 2023–2024"
tags: [subplot, plot, dot-operator, exp]
starter: |
  x = linspace(0, 10, 200);
  % Dùng subplot(2, 1, 1) và subplot(2, 1, 2) để vẽ hai đồ thị tắt dần
---

## Đề bài
Trên đoạn $x \in [0, 10]$ với 200 điểm (`x = linspace(0, 10, 200);`), chia một cửa sổ figure thành lưới `2×1` bằng `subplot`:

1. Ô trên `subplot(2, 1, 1)`: vẽ $y_1 = e^{-0.2x}\cos(2x)$, **màu xanh lá, nét liền** (`'g-'`), bật lưới và gắn `xlabel`, `ylabel`, `title`.
2. Ô dưới `subplot(2, 1, 2)`: vẽ $y_2 = e^{-0.2x}\sin(2x)$, **màu đỏ, nét chấm gạch** (`'r-.'`), bật lưới và gắn `xlabel`, `ylabel`, `title`.

## Kết quả mong đợi
Một figure gồm 2 ô subplot theo chiều dọc: ô 1 màu xanh lá nét liền, ô 2 màu đỏ nét chấm gạch, đều có lưới và nhãn đầy đủ.

## Gợi ý 1
Phép nhân giữa `exp(-0.2 * x)` và `cos(2 * x)` là nhân từng phần tử giữa hai vector, nên bắt buộc dùng `.*`.

## Gợi ý 2
Dùng `subplot(2, 1, 1)` trước lệnh `plot(..., 'g-')` và `subplot(2, 1, 2)` trước lệnh `plot(..., 'r-.')`.

## Gợi ý 3
```matlab
x = linspace(0, 10, 200);
subplot(2, 1, 1);
plot(x, exp(-0.2*x) .* cos(2*x), 'g-');
grid on; xlabel('x'); ylabel('y1'); title('Dao dong tat dan cos');

subplot(2, 1, 2);
plot(x, ..., 'r-.');
grid on; xlabel('x'); ylabel('y2'); title('Dao dong tat dan sin');
```

## Lời giải
```matlab
x = linspace(0, 10, 200);

subplot(2, 1, 1);
plot(x, exp(-0.2 * x) .* cos(2 * x), 'g-');
grid on;
xlabel('x');
ylabel('y1');
title('Dao dong tat dan cos');

subplot(2, 1, 2);
plot(x, exp(-0.2 * x) .* sin(2 * x), 'r-.');
grid on;
xlabel('x');
ylabel('y2');
title('Dao dong tat dan sin');
```

**Đáp án:** 1 figure có `2` ô subplot, tổng `2` đường với màu `['g', 'r']`, nét `['-', '-.']`, bật lưới và đầy đủ nhãn.

- Dòng 3–8: chọn ô 1 (`2×1`), vẽ $e^{-0.2x}\cos(2x)$ bằng toán tử `.*` với định dạng `'g-'`.
- Dòng 10–15: chọn ô 2 (`2×1`), vẽ $e^{-0.2x}\sin(2x)$ với định dạng `'r-.'`.

**Lỗi hay gặp:**
- Dùng `*` thay vì `.*` khi nhân `exp(-0.2*x)` với `cos(2*x)`.
- Nhầm định dạng nét chấm gạch `'-.'` thành nét chấm `':'` hoặc nét đứt `'--'`.
