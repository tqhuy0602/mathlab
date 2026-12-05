---
slug: bt9-nghich-dao-gauss-jordan
number: 84
title: "Tìm ma trận nghịch đảo 4x4 bằng biến đổi sơ cấp Gauss-Jordan"
topic: matrix
level: 2
source: "BT_9.pdf · Bài 6"
tags: [matrix, rref, eye, norm]
starter: |
  A = [1 2 3 4; 2 5 4 7; 3 7 8 12; 4 8 14 19];
  % Dùng rref([A eye(4)]) để tìm Ainv và kiểm tra sai số err
  Ainv = zeros(4, 4);
  err = 1;
---

## Đề bài
Cho ma trận vuông cấp 4:

$$A = \begin{pmatrix} 1 & 2 & 3 & 4 \\ 2 & 5 & 4 & 7 \\ 3 & 7 & 8 & 12 \\ 4 & 8 & 14 & 19 \end{pmatrix}$$

Dùng phương pháp Gauss-Jordan $(A \mid I_4) \to (I_4 \mid A^{-1})$ thông qua lệnh `rref([A eye(4)])`:
1. Trích 4 cột cuối làm ma trận nghịch đảo `Ainv`.
2. Tính sai số kiểm chứng `err = norm(A * Ainv - eye(4))`.

## Kết quả mong đợi
`Ainv` khớp hoàn toàn với `inv(A)` và `err ≈ 0` (nhỏ hơn `1e-12`).

## Gợi ý 1
Ghép `M = rref([A, eye(4)]);` cho ma trận kích thước `4×8`.

## Gợi ý 2
Trích 4 cột cuối bằng `Ainv = M(:, 5:8);`.

## Gợi ý 3
```matlab
A = [1 2 3 4; 2 5 4 7; 3 7 8 12; 4 8 14 19];
M = rref([A, eye(4)]);
Ainv = M(:, 5:8);
err = norm(A * Ainv - eye(4));
```

## Lời giải
```matlab
A = [1 2 3 4; 2 5 4 7; 3 7 8 12; 4 8 14 19];
M = rref([A, eye(4)]);
Ainv = M(:, 5:8);
err = norm(A * Ainv - eye(4));
```

**Đáp án:** phép khử Gauss-Jordan đưa nửa trái về $I_4$ và biến nửa phải thành đúng $A^{-1}$ với `err ≈ 0`.
