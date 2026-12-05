---
slug: bt6-ham-tong-ma-tran
number: 80
title: "Hàm HamTinh_Tong_Matran theo dòng hoặc cột"
topic: func
level: 2
source: "BT_6.pdf · Bài 7"
tags: [function, for, matrix]
starter: |
  S = HamTinh_Tong_Matran([2 1 2; 3 1 3], 1)
functionFiles:
  HamTinh_Tong_Matran.m: |
    function S = HamTinh_Tong_Matran(A, n)
    % n = 1: tổng theo cột (vector hàng); n = 2: tổng theo dòng (vector cột)
    S = [];
    end
---

## Đề bài
Viết hàm `S = HamTinh_Tong_Matran(A, n)` trong file `HamTinh_Tong_Matran.m` tính tổng ma trận `A` bằng vòng lặp `for` (**không dùng** hàm `sum`):

- Nếu `n = 1`: tính tổng theo từng **cột**, trả về vector hàng kích thước `1 × số_cột`.
- Nếu `n = 2`: tính tổng theo từng **dòng**, trả về vector cột kích thước `số_dòng × 1`.

## Kết quả mong đợi
Với `A = [2 1 2; 3 1 3]`: `n = 1 → [5 2 5]`; `n = 2 → [5; 7]`.

## Gợi ý 1
Lấy kích thước `[r, c] = size(A);`.

## Gợi ý 2
Khi `n == 1`: khởi tạo `S = zeros(1, c)`, cộng dồn từng cột; khi `n == 2`: khởi tạo `S = zeros(r, 1)`, cộng dồn từng dòng.

## Gợi ý 3
```matlab
function S = HamTinh_Tong_Matran(A, n)
[r, c] = size(A);
if n == 1
    S = zeros(1, c);
    for j = 1:c
        for i = 1:r, S(1, j) = S(1, j) + A(i, j); end
    end
else
    S = zeros(r, 1);
    for i = 1:r
        for j = 1:c, S(i, 1) = S(i, 1) + A(i, j); end
    end
end
end
```

## Lời giải
```matlab
S = HamTinh_Tong_Matran([2 1 2; 3 1 3], 1)
```
```matlab
% file: HamTinh_Tong_Matran.m
function S = HamTinh_Tong_Matran(A, n)
[r, c] = size(A);
if n == 1
    S = zeros(1, c);
    for j = 1:c
        for i = 1:r
            S(1, j) = S(1, j) + A(i, j);
        end
    end
elseif n == 2
    S = zeros(r, 1);
    for i = 1:r
        for j = 1:c
            S(i, 1) = S(i, 1) + A(i, j);
        end
    end
else
    S = [];
end
end
```

**Đáp án mẫu:** `n = 1` cho vector hàng giống `sum(A, 1)`, `n = 2` cho vector cột giống `sum(A, 2)`.
