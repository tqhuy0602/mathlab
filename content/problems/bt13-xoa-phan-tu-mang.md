---
slug: bt13-xoa-phan-tu-mang
number: 115
title: "Xóa phần tử trong mảng theo điều kiện bằng chỉ số logic"
topic: matrix
level: 2
source: "BT_13.pdf · Bài 2"
tags: [vector, logical, mod, isprime]
starter: |
  A = [1 2 3 4 5 6 7 8 9 12 13 18 20 23 24 25];
  % Tạo A1 (xóa số 2), A2 (xóa số chia hết cho 2 và 3), A3 (xóa số nguyên tố)
  A1 = A;
  A2 = A;
  A3 = A;
---

## Đề bài
Cho mảng số nguyên dương `A = [1 2 3 4 5 6 7 8 9 12 13 18 20 23 24 25];`. Tạo 3 mảng mới từ `A` (giữ nguyên thứ tự các phần tử còn lại):

1. `A1`: xóa tất cả các phần tử bằng `2`.
2. `A2`: xóa tất cả các phần tử chia hết cho cả `2` **và** `3` (tức chia hết cho `6`).
3. `A3`: xóa tất cả các phần tử là **số nguyên tố**.

## Kết quả mong đợi
`A1` bỏ `2`; `A2` bỏ `6, 12, 18, 24`; `A3` bỏ `2, 3, 5, 7, 13, 23`.

## Gợi ý 1
Trong MATLAB, có thể xóa bằng cách gán rỗng `A1(A1 == 2) = [];` hoặc lọc giữ lại `A1 = A(A ~= 2);`.

## Gợi ý 2
Với `A2`: `A2 = A(mod(A, 6) ~= 0);`; với `A3`: `A3 = A(~isprime(A));`.

## Gợi ý 3
```matlab
A = [1 2 3 4 5 6 7 8 9 12 13 18 20 23 24 25];
A1 = A(A ~= 2);
A2 = A(~(mod(A, 2) == 0 & mod(A, 3) == 0));
A3 = A(~isprime(A));
```

## Lời giải
```matlab
A = [1 2 3 4 5 6 7 8 9 12 13 18 20 23 24 25];
A1 = A(A ~= 2);
A2 = A(~(mod(A, 2) == 0 & mod(A, 3) == 0));
A3 = A(~isprime(A));
```

**Đáp án:** `A1` có 15 phần tử, `A2` có 12 phần tử, `A3 = [1 4 6 8 9 12 18 20 24 25]` (10 phần tử).

**Lỗi hay gặp:** dùng `&&` thay vì `&` trên biểu thức vector logic.
