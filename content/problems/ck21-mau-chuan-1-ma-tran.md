---
slug: ck21-mau-chuan-1-ma-tran
number: 128
title: "Mẫu đề 1 (2021–2022): Chuẩn 1 theo hàng và tích ngoài vector"
topic: func
level: 2
source: "Mẫu đề 1 · 2021–2022"
tags: [function, matrix, dot-operator]
starter: |
  A = [2 -5 1 4; 0 3 -2 6; -1 4 5 -3; 7 -2 0 1];
  % Tính u (chuẩn 1 từng dòng bằng vectornorm), v = A1 - A2 + A3 - A4, w = u .* v, F = w*w', G = w'*w
  u = zeros(4, 1);
  v = zeros(4, 1);
  w = zeros(4, 1);
  F = zeros(4, 4);
  G = 0;
functionFiles:
  vectornorm.m: |
    function normx = vectornorm(x)
    % Tính chuẩn 1 của vector x: sum(|x_i|)
    normx = 0;
    end
---

## Đề bài
Câu 1 — Đề thi thử 2021–2022:

1. Viết hàm `normx = vectornorm(x)` trong file `vectornorm.m` tính chuẩn 1 $\|x\|_1 = \sum_{i=1}^n |x_i|$ (không dùng `norm`).
2. Cho ma trận `A = [2 -5 1 4; 0 3 -2 6; -1 4 5 -3; 7 -2 0 1];`:
   - Tính vector cột `u` (`4×1`) trong đó `u(i) = vectornorm(A(i, :))`.
   - Tính vector cột tổng đan dấu 4 cột: `v = A(:, 1) - A(:, 2) + A(:, 3) - A(:, 4)`.
   - Tính tích từng phần tử `w = u .* v`, tích ngoài `F = w * w'` (`4×4`), và tích vô hướng `G = w' * w` (vô hướng).

## Kết quả mong đợi
`u = [12; 11; 13; 10]`, `v = [4; -11; 3; 8]`, `w = [48; -121; 39; 80]`, `G = 24866`.

## Gợi ý 1
Trong `vectornorm.m`, viết `normx = sum(abs(x));`.

## Gợi ý 2
Chú ý `u` và `v` đều là **vector cột** `4×1`, nên `w * w'` ra ma trận `4×4` còn `w' * w` ra số vô hướng.

## Gợi ý 3
```matlab
A = [2 -5 1 4; 0 3 -2 6; -1 4 5 -3; 7 -2 0 1];
u = zeros(4, 1);
for i = 1:4, u(i) = vectornorm(A(i, :)); end
v = A(:, 1) - A(:, 2) + A(:, 3) - A(:, 4);
w = u .* v; F = w * w'; G = w' * w;
```

## Lời giải
```matlab
A = [2 -5 1 4; 0 3 -2 6; -1 4 5 -3; 7 -2 0 1];
u = zeros(4, 1);
for i = 1:4
    u(i) = vectornorm(A(i, :));
end
v = A(:, 1) - A(:, 2) + A(:, 3) - A(:, 4);
w = u .* v;
F = w * w';
G = w' * w;
```
```matlab
% file: vectornorm.m
function normx = vectornorm(x)
normx = sum(abs(x));
end
```

**Đáp án:** `u = [12; 11; 13; 10]`, `v = [4; -11; 3; 8]`, `w = [48; -121; 39; 80]`, `G = 24866`.
