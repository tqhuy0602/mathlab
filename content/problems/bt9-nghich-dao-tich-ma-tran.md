---
slug: bt9-nghich-dao-tich-ma-tran
number: 81
title: "Kiểm chứng tính chất ma trận nghịch đảo và chuyển vị"
topic: matrix
level: 2
source: "BT_9.pdf · Bài 1"
tags: [matrix, inv, transpose, norm]
starter: |
  A = [2 4 5/2; -3/4 2 1/4; 1/4 1/2 2];
  B = [1 -1/2 3/4; 3/2 1/2 -2; 1/4 1 1/2];
  % Tính M1..M5 và sai số kiểm chứng e1, e2
  M1 = []; M2 = []; M3 = []; M4 = []; M5 = [];
  e1 = 1; e2 = 1;
---

## Đề bài
Cho hai ma trận:

$$A = \begin{pmatrix} 2 & 4 & 5/2 \\ -3/4 & 2 & 1/4 \\ 1/4 & 1/2 & 2 \end{pmatrix}, \qquad B = \begin{pmatrix} 1 & -1/2 & 3/4 \\ 3/2 & 1/2 & -2 \\ 1/4 & 1 & 1/2 \end{pmatrix}$$

Hãy tính các ma trận:
- `M1` $= A^{-1} B^{-1}$, `M2` $= (AB)^{-1}$, `M3` $= (BA)^{-1}$
- `M4` $= (A^{-1})^T$, `M5` $= (A^T)^{-1}$
- Hai chuẩn sai số kiểm chứng đẳng thức: `e1 = norm(M1 - M3)` và `e2 = norm(M4 - M5)`.

## Kết quả mong đợi
Ta thấy $(BA)^{-1} = A^{-1}B^{-1}$ và $(A^{-1})^T = (A^T)^{-1}$, do đó `e1 ≈ 0` và `e2 ≈ 0` (nhỏ hơn `1e-12`).

## Gợi ý 1
Dùng hàm `inv(...)` để lấy nghịch đảo và dấu `'` để chuyển vị.

## Gợi ý 2
Chú ý thứ tự đảo ngược khi nghịch đảo tích: $(BA)^{-1} = A^{-1} B^{-1}$ (khác $(AB)^{-1}$).

## Gợi ý 3
```matlab
M1 = inv(A) * inv(B);
M2 = inv(A * B);
M3 = inv(B * A);
M4 = inv(A)';
M5 = inv(A');
e1 = norm(M1 - M3);
e2 = norm(M4 - M5);
```

## Lời giải
```matlab
A = [2 4 5/2; -3/4 2 1/4; 1/4 1/2 2];
B = [1 -1/2 3/4; 3/2 1/2 -2; 1/4 1 1/2];
M1 = inv(A) * inv(B);
M2 = inv(A * B);
M3 = inv(B * A);
M4 = inv(A)';
M5 = inv(A');
e1 = norm(M1 - M3);
e2 = norm(M4 - M5);
```

**Đáp án:** `e1 ≈ 0`, `e2 ≈ 0`, khẳng định $(BA)^{-1} = A^{-1}B^{-1}$ và $(A^{-1})^T = (A^T)^{-1}$.
