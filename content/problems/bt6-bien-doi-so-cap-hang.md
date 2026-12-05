---
slug: bt6-bien-doi-so-cap-hang
number: 79
title: "Biến đổi sơ cấp trên dòng và tìm hạng ma trận"
topic: matrix
level: 2
source: "BT_6.pdf · Bài 5–6"
tags: [matrix, rref, rank]
starter: |
  A = [1 2 3 4; 2 4 6 8; 3 6 9 12];
  B = [1 -1 5 -1; 1 1 -2 3; 3 -1 8 1; 1 3 -9 7];
  % Biến đổi sơ cấp trên A và tìm dạng bậc thang rút gọn R, hạng r của B
  R = [];
  r = 0;
---

## Đề bài
Thực hiện hai yêu cầu sau:

1. Với $A = \begin{pmatrix} 1 & 2 & 3 & 4 \\ 2 & 4 & 6 & 8 \\ 3 & 6 & 9 & 12 \end{pmatrix}$, thực hiện biến đổi sơ cấp trực tiếp trên `A`: cộng dòng 3 với `(-3)` lần dòng 1, và cộng dòng 2 với `(-2)` lần dòng 1.
2. Với $B = \begin{pmatrix} 1 & -1 & 5 & -1 \\ 1 & 1 & -2 & 3 \\ 3 & -1 & 8 & 1 \\ 1 & 3 & -9 & 7 \end{pmatrix}$, đưa `B` về dạng bậc thang rút gọn `R = rref(B)` và tính hạng `r = rank(B)`.

## Kết quả mong đợi
Sau biến đổi, dòng 2 và dòng 3 của `A` toàn số `0`; hạng của `B` là `r = 2`.

## Gợi ý 1
Phép cộng dòng 3 với `-3` lần dòng 1: `A(3, :) = A(3, :) - 3 * A(1, :);`.

## Gợi ý 2
Dùng `R = rref(B);` và `r = rank(B);` để kiểm tra số dòng khác 0.

## Gợi ý 3
```matlab
A = [1 2 3 4; 2 4 6 8; 3 6 9 12];
A(3, :) = A(3, :) - 3 * A(1, :);
A(2, :) = A(2, :) - 2 * A(1, :);
B = [1 -1 5 -1; 1 1 -2 3; 3 -1 8 1; 1 3 -9 7];
R = rref(B);
r = rank(B);
```

## Lời giải
```matlab
A = [1 2 3 4; 2 4 6 8; 3 6 9 12];
A(3, :) = A(3, :) - 3 * A(1, :);
A(2, :) = A(2, :) - 2 * A(1, :);

B = [1 -1 5 -1; 1 1 -2 3; 3 -1 8 1; 1 3 -9 7];
R = rref(B);
r = rank(B);
```

**Đáp án:** `A = [1 2 3 4; 0 0 0 0; 0 0 0 0]`, `r = 2` (ma trận `R` chỉ còn 2 dòng đầu khác 0).
