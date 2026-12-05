---
slug: bt3m-tach-chi-so-chan-le
number: 70
title: "Tách các phần tử vị trí chẵn và lẻ của vector"
topic: matrix
level: 1
source: "BT3_Matran.pdf · Bài 6"
tags: [vector, indexing, colon]
starter: |
  % Tạo vecC (16 phần tử: 13, 17, ..., 73) rồi tách Codd và Ceven
  vecC = [];
  Codd = [];
  Ceven = [];
---

## Đề bài
Tạo vector hàng `vecC` gồm 16 phần tử bắt đầu từ `13`, bước nhảy `4`, kết thúc tại `73`. Sau đó dùng kỹ thuật chỉ số tách ra hai vector:

1. `Codd`: chứa tất cả các phần tử ở **vị trí chỉ số lẻ** của `vecC` (`[13 21 29 ... 69]`).
2. `Ceven`: chứa tất cả các phần tử ở **vị trí chỉ số chẵn** của `vecC` (`[17 25 33 ... 73]`).

## Kết quả mong đợi
`vecC` dài 16; `Codd = [13 21 29 37 45 53 61 69]`; `Ceven = [17 25 33 41 49 57 65 73]`.

## Gợi ý 1
Tạo `vecC = 13:4:73;`.

## Gợi ý 2
Chỉ số lẻ là `1:2:end`, chỉ số chẵn là `2:2:end`.

## Gợi ý 3
```matlab
vecC = 13:4:73;
Codd = vecC(1:2:end);
Ceven = vecC(2:2:end);
```

## Lời giải
```matlab
vecC = 13:4:73;
Codd = vecC(1:2:end);
Ceven = vecC(2:2:end);
```

**Đáp án:** `Codd` và `Ceven` đều dài 8 phần tử, lần lượt lấy theo chỉ số `1:2:end` và `2:2:end`.
