---
slug: bt6-truy-xuat-tong-ma-tran
number: 76
title: "Truy xuất hàng, tổng hàng/cột và cực trị của ma trận"
topic: matrix
level: 1
source: "BT_6.pdf · Bài 1"
tags: [matrix, sum, min, max]
starter: |
  A = [2 4 1; 6 7 2; 3 5 9];
  x = [];
  Y = [];
  S_r = [];
  S_c = [];
  mn = 0;
  mx = 0;
  S_all = 0;
---

## Đề bài
Cho ma trận:

$$A = \begin{pmatrix} 2 & 4 & 1 \\ 6 & 7 & 2 \\ 3 & 5 & 9 \end{pmatrix}$$

Thực hiện các yêu cầu sau:
1. `x`: dòng thứ nhất của `A`.
2. `Y`: 2 dòng cuối của `A`.
3. `S_r`: vector cột tổng theo từng **dòng** của `A` (`sum(A, 2)`).
4. `S_c`: vector hàng tổng theo từng **cột** của `A` (`sum(A, 1)`).
5. `mn`, `mx`: giá trị nhỏ nhất và lớn nhất toàn ma trận.
6. `S_all`: tổng tất cả các phần tử của `A`.

## Kết quả mong đợi
`x = [2 4 1]`, `S_r = [7; 15; 17]`, `S_c = [11 16 12]`, `mn = 1`, `mx = 9`, `S_all = 39`.

## Gợi ý 1
Dùng `A(1, :)`, `A(2:3, :)`, `sum(A, 2)`, `sum(A, 1)`.

## Gợi ý 2
Cực trị và tổng toàn ma trận có thể lấy qua `A(:)`: `min(A(:))`, `max(A(:))`, `sum(A(:))`.

## Gợi ý 3
```matlab
A = [2 4 1; 6 7 2; 3 5 9];
x = A(1, :);
Y = A(2:3, :);
S_r = sum(A, 2);
S_c = sum(A, 1);
mn = min(A(:)); mx = max(A(:)); S_all = sum(A(:));
```

## Lời giải
```matlab
A = [2 4 1; 6 7 2; 3 5 9];
x = A(1, :);
Y = A(2:3, :);
S_r = sum(A, 2);
S_c = sum(A, 1);
mn = min(A(:));
mx = max(A(:));
S_all = sum(A(:));
```

**Đáp án:** `x = [2 4 1]`, `Y = [6 7 2; 3 5 9]`, `S_r = [7; 15; 17]`, `S_c = [11 16 12]`, `mn = 1`, `mx = 9`, `S_all = 39`.

**Lỗi hay gặp:** gọi `max(A)` chỉ trả về vector cực đại theo từng cột, phải dùng `max(A(:))` hoặc `max(max(A))`.
