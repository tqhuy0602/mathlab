---
slug: bt6-tam-giac-duong-cheo
number: 77
title: "Hàm tách ma trận tam giác trên, dưới và đường chéo"
topic: func
level: 2
source: "BT_6.pdf · Bài 3 & 8"
tags: [function, for, matrix, nargout]
starter: |
  A = [1 2 3; 5 6 9; 10 11 15];
  [A_U, A_L, A_D] = tach_tam_giac(A)
functionFiles:
  tach_tam_giac.m: |
    function [A_U, A_L, A_D] = tach_tam_giac(A)
    % Dùng vòng lặp for tạo ma trận tam giác trên A_U, dưới A_L và đường chéo A_D
    n = size(A, 1);
    A_U = zeros(n, n);
    A_L = zeros(n, n);
    A_D = zeros(n, n);
    end
---

## Đề bài
Viết hàm `[A_U, A_L, A_D] = tach_tam_giac(A)` trong file `tach_tam_giac.m` dùng vòng lặp `for` tách một ma trận vuông `A` thành:

- `A_U`: ma trận tam giác trên (giữ các phần tử $i \le j$).
- `A_L`: ma trận tam giác dưới (giữ các phần tử $i \ge j$).
- `A_D`: ma trận đường chéo (giữ các phần tử $i = j$).

## Kết quả mong đợi
Với $A = [1 2 3; 5 6 9; 10 11 15]$: `A_D = diag([1 6 15])`, `A_U` có tam giác dưới bằng 0, `A_L` có tam giác trên bằng 0.

## Gợi ý 1
Duyệt `i = 1:n` và `j = 1:n`: nếu `i <= j` gán `A_U(i, j) = A(i, j)`; nếu `i >= j` gán `A_L(i, j) = A(i, j)`; nếu `i == j` gán `A_D(i, j) = A(i, j)`.

## Gợi ý 2
Khởi tạo trước cả 3 ma trận bằng `zeros(n, n)`.

## Gợi ý 3
```matlab
function [A_U, A_L, A_D] = tach_tam_giac(A)
n = size(A, 1);
A_U = zeros(n, n); A_L = zeros(n, n); A_D = zeros(n, n);
for i = 1:n
    for j = 1:n
        if i <= j, A_U(i, j) = A(i, j); end
        if i >= j, A_L(i, j) = A(i, j); end
        if i == j, A_D(i, j) = A(i, j); end
    end
end
end
```

## Lời giải
```matlab
A = [1 2 3; 5 6 9; 10 11 15];
[A_U, A_L, A_D] = tach_tam_giac(A)
```
```matlab
% file: tach_tam_giac.m
function [A_U, A_L, A_D] = tach_tam_giac(A)
n = size(A, 1);
A_U = zeros(n, n);
A_L = zeros(n, n);
A_D = zeros(n, n);
for i = 1:n
    for j = 1:n
        if i <= j
            A_U(i, j) = A(i, j);
        end
        if i >= j
            A_L(i, j) = A(i, j);
        end
        if i == j
            A_D(i, j) = A(i, j);
        end
    end
end
end
```

**Đáp án mẫu:** cả ba ma trận đều giữ nguyên đường chéo chính `[1 6 15]`, chỉ khác phần trên/dưới đường chéo.
