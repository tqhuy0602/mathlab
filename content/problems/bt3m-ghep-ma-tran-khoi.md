---
slug: bt3m-ghep-ma-tran-khoi
number: 71
title: "Xây dựng ma trận khối từ eye và ones"
topic: matrix
level: 2
source: "BT3_Matran.pdf · Bài 10–11"
tags: [matrix, eye, ones, zeros]
starter: |
  % Xây dựng ma trận B (6x6) và ma trận bàn cờ A (4x8)
  B = zeros(6, 6);
  A = zeros(4, 8);
---

## Đề bài
Dùng các hàm `eye`, `ones`, `zeros` và phép ghép ma trận xây dựng hai ma trận sau:

1. Ma trận `B` kích thước `6×6` gồm 4 khối đơn vị `eye(3)` xếp thành lưới `2×2`:
   $$B = \begin{bmatrix} I_3 & I_3 \\ I_3 & I_3 \end{bmatrix}$$
2. Ma trận bàn cờ `A` kích thước `4×8` ghép từ khối $O_1 = \text{ones}(2,2)$ và $Z_0 = \text{zeros}(2,2)$:
   $$A = \begin{bmatrix} O_1 & Z_0 & O_1 & Z_0 \\ Z_0 & O_1 & Z_0 & O_1 \end{bmatrix}$$

## Kết quả mong đợi
`B` kích thước `6×6` và `A` kích thước `4×8` đúng từng phần tử.

## Gợi ý 1
Với `B`: dùng `I = eye(3); B = [I I; I I];` (hoặc `repmat(eye(3), 2, 2)`).

## Gợi ý 2
Với `A`: tạo khối `M = [ones(2,2) zeros(2,2); zeros(2,2) ones(2,2)];` rồi ghép ngang `A = [M M];`.

## Gợi ý 3
```matlab
I = eye(3);
B = [I I; I I];
M = [ones(2, 2) zeros(2, 2); zeros(2, 2) ones(2, 2)];
A = [M M];
```

## Lời giải
```matlab
I = eye(3);
B = [I, I; I, I];

O = ones(2, 2);
Z = zeros(2, 2);
M = [O, Z; Z, O];
A = [M, M];
```

**Đáp án:** `B` kích thước `6×6` có tổng phần tử bằng `12`; `A` kích thước `4×8` có tổng phần tử bằng `16`.
