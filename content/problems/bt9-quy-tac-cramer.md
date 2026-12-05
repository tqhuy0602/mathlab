---
slug: bt9-quy-tac-cramer
number: 83
title: "Hàm giải hệ phương trình tổng quát bằng quy tắc Cramer"
topic: func
level: 3
premium: true
source: "BT_9.pdf · Bài 5, 8, 11"
tags: [function, for, det, cramer]
starter: |
  A = [3 3 4; 1 1 4; 2 -5 4];
  b = [2; -2; 3];
  x = He_PT(A, b)
functionFiles:
  He_PT.m: |
    function x = He_PT(A, b)
    % Giải hệ Ax = b bằng quy tắc Cramer (trả [] nếu không vuông hoặc det(A)==0)
    x = [];
    end
---

## Đề bài
Viết hàm `x = He_PT(A, b)` trong file `He_PT.m` giải hệ phương trình tuyến tính $Ax = b$ cấp $n$ bất kỳ bằng **quy tắc Cramer**:

- Kiểm tra `A` là ma trận vuông cùng số hàng với `b` và $|\det(A)| > 10^{-12}$; nếu không thỏa thì trả về `[]`.
- Với mỗi $i = 1, \dots, n$, tạo ma trận $A_i$ bằng cách thay cột $i$ của `A` bởi vector cột `b` và tính $x(i) = \frac{\det(A_i)}{\det(A)}$.

## Kết quả mong đợi
Với hệ $3\times 3$ trong đề: `x = [2; 0; -1]`. Hàm cũng chạy đúng cho hệ $4\times 4$ và $5\times 5$.

## Gợi ý 1
Tính `D = det(A);`. Khởi tạo vector cột `x = zeros(n, 1);`.

## Gợi ý 2
Trong vòng `for i = 1:n`, sao chép `Ai = A; Ai(:, i) = b(:); x(i) = det(Ai) / D;`.

## Gợi ý 3
```matlab
function x = He_PT(A, b)
[m, n] = size(A);
if m ~= n || length(b) ~= n, x = []; return; end
D = det(A);
if abs(D) < 1e-12, x = []; return; end
x = zeros(n, 1);
for i = 1:n
    Ai = A;
    Ai(:, i) = b(:);
    x(i) = det(Ai) / D;
end
end
```

## Lời giải
```matlab
A = [3 3 4; 1 1 4; 2 -5 4];
b = [2; -2; 3];
x = He_PT(A, b)
```
```matlab
% file: He_PT.m
function x = He_PT(A, b)
[m, n] = size(A);
if m ~= n || length(b) ~= n
    x = [];
    return;
end
D = det(A);
if abs(D) < 1e-12
    x = [];
    return;
end
x = zeros(n, 1);
for i = 1:n
    Ai = A;
    Ai(:, i) = b(:);
    x(i) = det(Ai) / D;
end
end
```

**Đáp án mẫu:** hệ $2\times 2$ cho `[2; -1]`, hệ $3\times 3$ cho `[2; 0; -1]`, hệ $4\times 4$ trong BT_9 Bài 8a cho nghiệm chính xác.
