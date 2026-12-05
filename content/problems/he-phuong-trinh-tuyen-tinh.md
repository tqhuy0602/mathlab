---
slug: he-phuong-trinh-tuyen-tinh
number: 8
title: Giải hệ phương trình tuyến tính Ax = b
topic: matrix
level: 2
source: "Đề 2 · 2021–2022"
tags: [linalg, backslash, norm]
starter: |
  % Nhập ma trận A, vector cột b và tìm nghiệm x, sai số r
  A = zeros(3, 3);
  b = zeros(3, 1);
  x = zeros(3, 1);
  r = 1;
---

## Đề bài
Cho hệ phương trình tuyến tính 3 ẩn:

$$\begin{cases} 2x_1 + x_2 - x_3 = 8 \\ -3x_1 - x_2 + 2x_3 = -11 \\ -2x_1 + x_2 + 2x_3 = -3 \end{cases}$$

Hãy viết chương trình MATLAB:
1. Khởi tạo ma trận hệ số `A` (`3×3`) và vector cột vế phải `b` (`3×1`).
2. Giải tìm nghiệm cột `x` thỏa mãn $Ax = b$ bằng toán tử chia trái `\`.
3. Tính chuẩn Euclid của vector phần dư `r = norm(A * x - b)`.

## Kết quả mong đợi
- Nghiệm `x = [2; 3; -1]`.
- Chuẩn sai số `r ≈ 0` (nhỏ hơn `1e-12`).

## Gợi ý 1
Viết hệ dưới dạng ma trận $Ax = b$, trong đó `b` là vector **cột** kích thước `3×1` (dùng dấu `;` giữa các phần tử).

## Gợi ý 2
Dùng toán tử chia trái `x = A \ b;` (chính xác và ổn định hơn `inv(A) * b`) và hàm `norm`.

## Gợi ý 3
```matlab
A = [2 1 -1; -3 -1 2; -2 1 2];
b = [8; -11; -3];
x = A \ b;
r = norm(...);
```

## Lời giải
```matlab
A = [2 1 -1; -3 -1 2; -2 1 2];
b = [8; -11; -3];
x = A \ b;
r = norm(A * x - b);
```

**Đáp án:** `x = [2; 3; -1]`, `r ≈ 0` (xấp xỉ `1e-15`).

- Dòng 1–2: lập ma trận hệ số `A` (`3×3`) và vector cột `b` (`3×1`).
- Dòng 3: toán tử chia trái `A \ b` giải trực tiếp hệ tuyến tính bằng khử Gauss.
- Dòng 4: `norm(A * x - b)` đo độ lệch của nghiệm vừa tìm được.

**Lỗi hay gặp:**
- Khai báo `b = [8 -11 -3]` (vector hàng `1×3`) thay vì vector cột `[8; -11; -3]`, gây lỗi kích thước khi tính `A \ b`.
- Nhầm toán tử `/` (chia phải) thay cho `\` (chia trái).
