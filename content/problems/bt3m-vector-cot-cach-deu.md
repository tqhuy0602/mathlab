---
slug: bt3m-vector-cot-cach-deu
number: 69
title: "Tạo vector cột 15 phần tử cách đều"
topic: matrix
level: 1
source: "BT3_Matran.pdf · Bài 3"
tags: [linspace, transpose, vector]
starter: |
  % Tạo vector cột v (15x1) cách đều từ -21 đến 12
  v = [];
---

## Đề bài
Tạo một **vector cột** `v` kích thước `15×1` gồm 15 phần tử cách đều nhau, trong đó phần tử đầu tiên là `-21` và phần tử cuối cùng là `12`.

## Kết quả mong đợi
`v` có kích thước `15×1`, `v(1) = -21`, `v(15) = 12`, khoảng cách giữa hai phần tử liên tiếp là $\frac{33}{14}$.

## Gợi ý 1
Hàm `linspace(-21, 12, 15)` tạo vector hàng `1×15`.

## Gợi ý 2
Thêm toán tử chuyển vị `'` ở cuối: `v = linspace(-21, 12, 15)';`.

## Gợi ý 3
```matlab
v = linspace(-21, 12, 15)';
```

## Lời giải
```matlab
v = linspace(-21, 12, 15)';
```

**Đáp án:** `v = linspace(-21, 12, 15)'` tạo vector cột `15×1` đi từ `-21` đến `12`.

**Lỗi hay gặp:** quên chuyển vị `'`, để `v` là vector hàng `1×15`.
