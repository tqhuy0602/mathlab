---
slug: bt11-tiep-tuyen-song-song-ox
number: 109
title: "Tìm điểm có tiếp tuyến song song trục Ox và vẽ đồ thị"
topic: symbolic
level: 2
source: "BT_11.pdf · Bài 8"
tags: [syms, diff, solve, plot]
starter: |
  syms x
  y = 2*x^3 + 3*x^2 - 12*x + 1;
  % Tìm x_ct (nghiệm y' = 0), y_ct (tung độ tương ứng) và vẽ (C) trên [-3, 3]
  x_ct = [];
  y_ct = [];
---

## Đề bài
Cho đường cong $(C): y = 2x^3 + 3x^2 - 12x + 1$.

1. Dùng symbolic (`syms x`, `diff`, `solve`) tìm các hoành độ `x_ct` mà tại đó tiếp tuyến với $(C)$ song song trục hoành ($y'(x) = 0$).
2. Tính các tung độ tương ứng `y_ct = double(subs(y, x, x_ct))` (hoặc tính trực tiếp bằng biểu thức số).
3. Vẽ đường cong $(C)$ trên `[-3, 3]` màu xanh dương nét liền và đánh dấu 2 điểm cực trị bằng `hold on` (màu đỏ).

## Kết quả mong đợi
`x_ct = [-2; 1]` và `y_ct = [21; -6]`.

## Gợi ý 1
Đạo hàm $y'(x) = 6x^2 + 6x - 12 = 0$ có hai nghiệm `x_ct = solve(diff(y, x) == 0, x)` là `[-2; 1]`.

## Gợi ý 2
Thế vào biểu thức số `y_ct = 2*x_ct.^3 + 3*x_ct.^2 - 12*x_ct + 1;` để nhận vector tung độ nhanh gọn.

## Gợi ý 3
```matlab
syms x
y = 2*x^3 + 3*x^2 - 12*x + 1;
x_ct = solve(diff(y, x) == 0, x);
y_ct = 2*x_ct.^3 + 3*x_ct.^2 - 12*x_ct + 1;
xx = linspace(-3, 3, 120);
plot(xx, 2*xx.^3 + 3*xx.^2 - 12*xx + 1, 'b-'); hold on;
plot(x_ct, y_ct, 'ro');
grid on; xlabel('x'); ylabel('y'); title('Tiep tuyen song song Ox'); legend('(C)', 'Cuc tri');
```

## Lời giải
```matlab
syms x
y = 2*x^3 + 3*x^2 - 12*x + 1;
x_ct = solve(diff(y, x) == 0, x);
y_ct = 2 * x_ct.^3 + 3 * x_ct.^2 - 12 * x_ct + 1;

xx = linspace(-3, 3, 120);
plot(xx, 2 * xx.^3 + 3 * xx.^2 - 12 * xx + 1, 'b-');
hold on;
plot(x_ct, y_ct, 'ro');
grid on;
xlabel('x');
ylabel('y');
title('Do thi (C) va cac diem tiep tuyen song song Ox');
legend('(C)', 'Diem cuc tri');
```

**Đáp án:** hai điểm cần tìm là $(-2, 21)$ (cực đại) và $(1, -6)$ (cực tiểu).
