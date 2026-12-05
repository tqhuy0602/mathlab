---
slug: thao-tac-ma-tran
number: 6
title: Khởi tạo, cắt lát và tính định thức ma trận
topic: matrix
level: 1
source: "Slide chương 2"
tags: [matrix, det, transpose]
starter: |
  % Khởi tạo ma trận A và tính B, At, d
  A = zeros(3, 3);
  B = zeros(2, 2);
  At = zeros(3, 3);
  d = 0;
---

## Đề bài
Cho ma trận vuông cấp 3:

$$A = \begin{pmatrix} 2 & 1 & 3 \\ 0 & 4 & -1 \\ 5 & 2 & 1 \end{pmatrix}$$

Hãy viết chương trình MATLAB thực hiện lần lượt các yêu cầu:
1. Khởi tạo ma trận `A`.
2. Trích xuất ma trận con `B` gồm **2 hàng đầu** và **2 cột cuối** của `A`.
3. Tính ma trận chuyển vị `At` của `A`.
4. Tính định thức của `A` và lưu vào biến `d`.

## Kết quả mong đợi
- `B = [1 3; 4 -1]`
- `At = [2 0 5; 1 4 2; 3 -1 1]`
- `d = -53`

## Gợi ý 1
Trong MATLAB, chỉ số hàng và cột bắt đầu từ `1`. Dùng toán tử `:` để lấy một dải chỉ số liên tiếp.

## Gợi ý 2
Dùng `A(1:2, 2:3)` để cắt lát, `A'` (hoặc `transpose(A)`) để chuyển vị, và `det(A)` để tính định thức.

## Gợi ý 3
```matlab
A = [2 1 3; 0 4 -1; 5 2 1];
B = A(1:2, ...);
At = A';
d = det(...);
```

## Lời giải
```matlab
A = [2 1 3; 0 4 -1; 5 2 1];
B = A(1:2, 2:3);
At = A';
d = det(A);
```

**Đáp án:** `B = [1 3; 4 -1]`, `At = [2 0 5; 1 4 2; 3 -1 1]`, `d = -53`.

- Dòng 1: khởi tạo ma trận `A` kích thước `3×3`, các hàng cách nhau bằng dấu `;`.
- Dòng 2: lấy hàng `1:2` và cột `2:3` (cũng có thể viết `A(1:2, end-1:end)`).
- Dòng 3: toán tử `'` lấy chuyển vị của ma trận thực `A`.
- Dòng 4: hàm `det(A)` trả về định thức `-53`.

**Lỗi hay gặp:**
- Nhầm thứ tự hàng/cột khi cắt lát (viết `A(2:3, 1:2)` thay vì `A(1:2, 2:3)`).
- Đánh chỉ số từ `0` giống C/Python thay vì từ `1` theo chuẩn MATLAB.
