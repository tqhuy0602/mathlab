---
slug: bt3m-kiem-tra-doi-xung-unita
number: 74
title: "Hàm kiểm tra ma trận đối xứng và ma trận trực giao"
topic: func
level: 2
source: "BT3_Matran.pdf · TH Bài 4–6"
tags: [function, matrix, for, nargout]
starter: |
  [la_dx, la_unita] = kiem_tra_mt([0 1; 1 0])
functionFiles:
  kiem_tra_mt.m: |
    function [la_dx, la_unita] = kiem_tra_mt(A)
    % Trả về 2 giá trị logic: la_dx (A' == A) và la_unita (A'*A == I)
    la_dx = false;
    la_unita = false;
    end
---

## Đề bài
Viết hàm `[la_dx, la_unita] = kiem_tra_mt(A)` trong file `kiem_tra_mt.m` nhận vào ma trận thực `A` và trả về 2 giá trị logic:

1. `la_dx`: `true` nếu `A` là ma trận vuông **đối xứng** ($A_{ij} = A_{ji}$ với mọi $i, j$, sai số `1e-9`), kiểm tra bằng vòng lặp `for`.
2. `la_unita`: `true` nếu `A` là ma trận vuông **trực giao / unita thực** ($A^{-1} = A^T$, tức $\|A^T A - I\| < 10^{-9}$).

## Kết quả mong đợi
Với `A = [0 1; 1 0]`: `la_dx = true, la_unita = true`. Với ma trận quay `[0 -1; 1 0]`: `la_dx = false, la_unita = true`.

## Gợi ý 1
Kiểm tra trước `[m, n] = size(A);`: nếu `m ~= n` thì cả hai đều `false`.

## Gợi ý 2
Với `la_dx`, duyệt `i = 1:n, j = i+1:n` kiểm tra `abs(A(i,j) - A(j,i)) > 1e-9`. Với `la_unita`, kiểm tra `norm(A' * A - eye(n)) < 1e-9`.

## Gợi ý 3
```matlab
function [la_dx, la_unita] = kiem_tra_mt(A)
[m, n] = size(A);
if m ~= n, la_dx = false; la_unita = false; return; end
la_dx = true;
for i = 1:n
    for j = i+1:n
        if abs(A(i, j) - A(j, i)) > 1e-9, la_dx = false; end
    end
end
la_unita = norm(A' * A - eye(n)) < 1e-9;
end
```

## Lời giải
```matlab
[la_dx, la_unita] = kiem_tra_mt([0 1; 1 0])
```
```matlab
% file: kiem_tra_mt.m
function [la_dx, la_unita] = kiem_tra_mt(A)
[m, n] = size(A);
if m ~= n
    la_dx = false;
    la_unita = false;
    return;
end
la_dx = true;
for i = 1:n
    for j = i+1:n
        if abs(A(i, j) - A(j, i)) > 1e-9
            la_dx = false;
        end
    end
end
la_unita = norm(A' * A - eye(n)) < 1e-9;
end
```

**Đáp án mẫu:** kiểm tra `A' * A == I` tránh phải gọi `inv(A)` khi ma trận suy biến không khả nghịch.
