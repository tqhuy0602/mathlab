---
slug: sheet-chuan-hoa-cot
number: 139
title: "Hàm chuẩn hóa các cột ma trận về tổng bằng 1"
topic: func
level: 2
source: "Sheet · Chương 3 Bài 67"
tags: [function, matrix, sum]
starter: |
  B = chuan_hoa_cot([1 0 2; 3 0 6])
functionFiles:
  chuan_hoa_cot.m: |
    function B = chuan_hoa_cot(A)
    % Chia mỗi cột cho tổng của nó để tổng cột bằng 1; cột tổng bằng 0 giữ nguyên
    B = A;
    end
---

## Đề bài
Viết hàm `B = chuan_hoa_cot(A)` trong file `chuan_hoa_cot.m` nhận ma trận không âm `A` và trả về ma trận `B` sao cho:

- Mỗi cột có tổng dương được chia cho tổng các phần tử của cột đó (tổng cột mới bằng `1`).
- Cột nào có tổng bằng `0` thì **giữ nguyên toàn 0** (không sinh `NaN`).

## Kết quả mong đợi
Với `A = [1 0 2; 3 0 6]`, ta được `B = [0.25 0 0.25; 0.75 0 0.75]`.

## Gợi ý 1
Tính vector tổng từng cột `s = sum(A, 1);`.

## Gợi ý 2
Thay các tổng bằng 0 thành `1` trước khi chia (`s(s == 0) = 1;`) hoặc duyệt từng cột kiểm tra `if s(j) ~= 0`.

## Gợi ý 3
```matlab
function B = chuan_hoa_cot(A)
s = sum(A, 1);
s(s == 0) = 1;
B = A ./ repmat(s, size(A, 1), 1);
end
```

## Lời giải
```matlab
B = chuan_hoa_cot([1 0 2; 3 0 6])
```
```matlab
% file: chuan_hoa_cot.m
function B = chuan_hoa_cot(A)
s = sum(A, 1);
s(s == 0) = 1;
B = A ./ repmat(s, size(A, 1), 1);
end
```

**Đáp án mẫu:** mẹo gán `s(s == 0) = 1` đảm bảo các cột toàn `0` chia cho `1` vẫn là `0`, tránh `0/0 = NaN`.
