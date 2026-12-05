---
slug: sheet-chi-so-logic-vector
number: 131
title: "Biến đổi vector có điều kiện bằng chỉ số logic"
topic: matrix
level: 2
source: "Sheet · Chương 1 Bài 10"
tags: [vector, logical, mod, mean]
starter: |
  x = [3 15 9 12 -1 0 -12 9 6 1];
  % Tạo x1, x2, x3, y, x4 từ bản sao của x
  x1 = x; x2 = x; x3 = x; y = []; x4 = x;
---

## Đề bài
Cho `x = [3 15 9 12 -1 0 -12 9 6 1];`. Từ `x`, tạo độc lập 5 biến sau bằng chỉ số logic:

1. `x1`: chuyển tất cả các phần tử **dương** (`> 0`) thành `0`.
2. `x2`: chuyển tất cả các **bội của 3** (`mod(x, 3) == 0`) thành `3`.
3. `x3`: nhân tất cả các phần tử **chẵn** (`mod(x, 2) == 0`) với `5`.
4. `y`: vector chứa các phần tử **lớn hơn 10** của `x`.
5. `x4`: chuyển tất cả các phần tử **nhỏ hơn trung bình cộng** `mean(x)` thành `0`.

## Kết quả mong đợi
`y = [15 12]`; `mean(x) = 4.2` nên `x4` chỉ giữ lại các phần tử `>= 4.2` (6, 9, 12, 15).

## Gợi ý 1
Gán bản sao trước khi sửa: `x1 = x; x1(x1 > 0) = 0;`.

## Gợi ý 2
Với `x3`: `x3 = x; m = mod(x3, 2) == 0; x3(m) = x3(m) * 5;`.

## Gợi ý 3
```matlab
x = [3 15 9 12 -1 0 -12 9 6 1];
x1 = x; x1(x1 > 0) = 0;
x2 = x; x2(mod(x2, 3) == 0) = 3;
x3 = x; x3(mod(x3, 2) == 0) = x3(mod(x3, 2) == 0) * 5;
y = x(x > 10);
x4 = x; x4(x4 < mean(x)) = 0;
```

## Lời giải
```matlab
x = [3 15 9 12 -1 0 -12 9 6 1];
x1 = x; x1(x1 > 0) = 0;
x2 = x; x2(mod(x2, 3) == 0) = 3;
x3 = x; mask = mod(x3, 2) == 0; x3(mask) = x3(mask) * 5;
y = x(x > 10);
x4 = x; x4(x4 < mean(x)) = 0;
```

**Đáp án:** `x1 = [0 0 0 0 -1 0 -12 0 0 0]`, `y = [15 12]`, `x4 = [0 15 9 12 0 0 0 9 6 0]`.
