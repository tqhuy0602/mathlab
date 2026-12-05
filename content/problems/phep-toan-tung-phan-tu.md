---
slug: phep-toan-tung-phan-tu
number: 7
title: Phép toán từng phần tử trên vector
topic: matrix
level: 2
source: "Đề 1 · 2020–2021"
tags: [linspace, dot-operator, max, mean]
starter: |
  x = linspace(0, 2, 11);
  % Tính vector y và các giá trị ymax, tb
  y = zeros(size(x));
  ymax = 0;
  tb = 0;
---

## Đề bài
Tạo vector `x` gồm 11 điểm cách đều trên đoạn $[0, 2]$ bằng hàm `linspace`. Sau đó tính vector `y` theo từng phần tử:

$$y = \frac{\sin(x) + x^2}{x + 1}$$

Tiếp theo, lưu giá trị lớn nhất của `y` vào biến `ymax` và giá trị trung bình của `y` vào biến `tb`.

## Kết quả mong đợi
- `y` là vector hàng kích thước `1×11`, với $y(1) = 0$ và $y(11) = \frac{\sin(2) + 4}{3} \approx 1.6364$.
- `ymax ≈ 1.6364`, `tb ≈ 0.8782`.

## Gợi ý 1
Khi chia hoặc lũy thừa từng phần tử của vector, cần đặt dấu chấm `.` trước toán tử (`./`, `.^`).

## Gợi ý 2
Dùng `linspace(0, 2, 11)`, `sin(x)`, `.^`, `./`, `max(y)` và `mean(y)`.

## Gợi ý 3
```matlab
x = linspace(0, 2, 11);
y = (sin(x) + x.^2) ./ (x + 1);
ymax = max(...);
tb = mean(...);
```

## Lời giải
```matlab
x = linspace(0, 2, 11);
y = (sin(x) + x.^2) ./ (x + 1);
ymax = max(y);
tb = mean(y);
```

**Đáp án:** `ymax ≈ 1.636432`, `tb ≈ 0.878179` (vector `y` dài 11 phần tử tăng từ `0` đến `1.6364`).

- Dòng 1: `linspace(0, 2, 11)` sinh 11 mốc `0, 0.2, 0.4, …, 2.0`.
- Dòng 2: dùng `x.^2` để bình phương từng phần tử và `./` để chia từng phần tử giữa tử số và mẫu số.
- Dòng 3–4: dùng `max(y)` và `mean(y)` lấy giá trị lớn nhất và trung bình cộng.

**Lỗi hay gặp:**
- Viết `x^2` hoặc `/` thay vì `x.^2` và `./`, gây lỗi kích thước ma trận (`dot-operator`).
- Dùng `linspace(0, 2, 10)` thay vì `11` điểm.
