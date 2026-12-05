---
slug: bt3m-lap-phan-tu-vector
number: 73
title: "Hàm lặp mỗi phần tử của vector n lần"
topic: func
level: 2
source: "BT3_Matran.pdf · TH Bài 2 · Sheet Ch.2 Bài 20"
tags: [function, vector, for]
starter: |
  y = repel([1 3 4], 4)
functionFiles:
  repel.m: |
    function y = repel(x, n)
    % Lặp mỗi phần tử của vector hàng x đúng n lần
    y = [];
    end
---

## Đề bài
Viết hàm `y = repel(x, n)` trong file `repel.m` nhận vào một vector hàng `x` và số nguyên dương `n`, trả về vector hàng `y` trong đó mỗi phần tử của `x` được lặp lại liên tiếp đúng `n` lần.

## Kết quả mong đợi
`repel([1 3 4], 4)` trả về `[1 1 1 1 3 3 3 3 4 4 4 4]`.

## Gợi ý 1
Có thể dùng vòng lặp `for` nối thêm `x(i) * ones(1, n)` hoặc dùng `repmat(x, n, 1)` rồi trải phẳng `(:)'`.

## Gợi ý 2
Kiểm tra trường hợp `x` chỉ có 1 phần tử hoặc `n = 1`.

## Gợi ý 3
```matlab
function y = repel(x, n)
y = [];
for i = 1:length(x)
    y = [y, x(i) * ones(1, n)];
end
end
```

## Lời giải
```matlab
y = repel([1 3 4], 4)
```
```matlab
% file: repel.m
function y = repel(x, n)
y = [];
for i = 1:length(x)
    y = [y, x(i) * ones(1, n)];
end
end
```

**Đáp án mẫu:** `repel([1 3 4], 4) = [1 1 1 1 3 3 3 3 4 4 4 4]`, `repel([5 -2], 3) = [5 5 5 -2 -2 -2]`.

- Cách ngắn gọn 1 dòng dùng ma trận: `M = repmat(x, n, 1); y = M(:)';`.
