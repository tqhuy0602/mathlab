---
slug: bt9-giai-he-rref
number: 82
title: "Giải hệ phương trình bằng rref và phép chia trái"
topic: matrix
level: 2
source: "BT_9.pdf · Bài 2"
tags: [matrix, rref, backslash]
starter: |
  % Giải hai hệ phương trình 3 ẩn bằng rref và toán tử \
  R1 = []; X1 = [];
  R2 = []; X2 = [];
---

## Đề bài
Giải hai hệ phương trình tuyến tính sau:

1. Hệ 1: $x - 2y + 3z = 9$, $-x + 3y = -4$, $2x - 5y + 5z = 17$.
   Dùng `R1 = rref([A1 b1])` và trích cột nghiệm cuối lưu vào vector cột `X1`.
2. Hệ 2: $3x + 3y + 4z = 2$, $x + y + 4z = -2$, $2x - 5y + 4z = 3$.
   Giải bằng `X2 = A2 \ b2` và tính dạng bậc thang rút gọn `R2 = rref([A2 b2])`.

## Kết quả mong đợi
`X1 = [1; -1; 2]` và `X2 = [2; 0; -1]`.

## Gợi ý 1
Ghép ma trận mở rộng bằng `[A1, b1]` với `b1` là vector cột `3×1`.

## Gợi ý 2
Cột nghiệm cuối của `R1` là `R1(:, end)`.

## Gợi ý 3
```matlab
A1 = [1 -2 3; -1 3 0; 2 -5 5]; b1 = [9; -4; 17];
R1 = rref([A1 b1]); X1 = R1(:, end);
A2 = [3 3 4; 1 1 4; 2 -5 4]; b2 = [2; -2; 3];
X2 = A2 \ b2; R2 = rref([A2 b2]);
```

## Lời giải
```matlab
A1 = [1 -2 3; -1 3 0; 2 -5 5];
b1 = [9; -4; 17];
R1 = rref([A1 b1]);
X1 = R1(:, end);

A2 = [3 3 4; 1 1 4; 2 -5 4];
b2 = [2; -2; 3];
X2 = A2 \ b2;
R2 = rref([A2 b2]);
```

**Đáp án:** `X1 = [1; -1; 2]`, `X2 = [2; 0; -1]`.

- Cả `rref([A b])` và toán tử `A \ b` đều cho cùng nghiệm chính xác.
