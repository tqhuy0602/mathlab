---
slug: bt6-cong-nhan-ma-tran-for
number: 78
title: "Hàm cộng và nhân hai ma trận bằng vòng lặp for"
topic: func
level: 3
premium: true
source: "BT_6.pdf · Bài 4, 9, 10"
tags: [function, for, matrix]
starter: |
  A = [1 2 3; 4 5 6];
  B = [7 8 9; 1 2 3];
  S = Tong_Matran(A, B)
  P = Tich_Matran(A, B')
functionFiles:
  Tong_Matran.m: |
    function S = Tong_Matran(A, B)
    % Tính S = A + B bằng vòng lặp for (trả [] nếu khác kích thước)
    S = [];
    end
  Tich_Matran.m: |
    function P = Tich_Matran(A, B)
    % Tính P = A * B bằng 3 vòng lặp for (trả [] nếu không nhân được)
    P = [];
    end
---

## Đề bài
Viết hai file hàm sử dụng vòng lặp `for`:

1. `Tong_Matran.m`: `S = Tong_Matran(A, B)` tính tổng $S_{ij} = A_{ij} + B_{ij}$ bằng 2 vòng `for` lồng nhau (nếu `A, B` không cùng kích thước, trả về `[]`).
2. `Tich_Matran.m`: `P = Tich_Matran(A, B)` tính tích ma trận $P_{ij} = \sum_{k=1}^{p} A_{ik} B_{kj}$ bằng 3 vòng `for` lồng nhau (nếu số cột `A` khác số hàng `B`, trả về `[]`).

## Kết quả mong đợi
`Tong_Matran` trả về `A + B`, `Tich_Matran` trả về `A * B`, và trả `[]` khi kích thước không tương thích.

## Gợi ý 1
Kiểm tra `[m1, n1] = size(A); [m2, n2] = size(B);`. Phép cộng cần `m1 == m2 && n1 == n2`; phép nhân cần `n1 == m2`.

## Gợi ý 2
Với phép nhân, khởi tạo `P = zeros(m1, n2);` rồi tính `P(i, j) = P(i, j) + A(i, k) * B(k, j);` với `k = 1:n1`.

## Gợi ý 3
```matlab
function P = Tich_Matran(A, B)
[m1, n1] = size(A); [m2, n2] = size(B);
if n1 ~= m2, P = []; return; end
P = zeros(m1, n2);
for i = 1:m1
    for j = 1:n2
        for k = 1:n1
            P(i, j) = P(i, j) + A(i, k) * B(k, j);
        end
    end
end
end
```

## Lời giải
```matlab
A = [1 2 3; 4 5 6];
B = [7 8 9; 1 2 3];
S = Tong_Matran(A, B)
P = Tich_Matran(A, B')
```
```matlab
% file: Tong_Matran.m
function S = Tong_Matran(A, B)
[m1, n1] = size(A);
[m2, n2] = size(B);
if m1 ~= m2 || n1 ~= n2
    S = [];
    return;
end
S = zeros(m1, n1);
for i = 1:m1
    for j = 1:n1
        S(i, j) = A(i, j) + B(i, j);
    end
end
end
```
```matlab
% file: Tich_Matran.m
function P = Tich_Matran(A, B)
[m1, n1] = size(A);
[m2, n2] = size(B);
if n1 ~= m2
    P = [];
    return;
end
P = zeros(m1, n2);
for i = 1:m1
    for j = 1:n2
        for k = 1:n1
            P(i, j) = P(i, j) + A(i, k) * B(k, j);
        end
    end
end
end
```

**Đáp án mẫu:** kiểm tra kích thước trước khi cấp phát ma trận kết quả giúp xử lý an toàn trường hợp đầu vào không tương thích.
