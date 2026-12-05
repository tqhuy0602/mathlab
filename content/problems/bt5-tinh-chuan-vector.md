---
slug: bt5-tinh-chuan-vector
number: 65
title: "Hàm TinhChuan_Vector theo tham số loại chuẩn"
topic: func
level: 2
source: "BT_5.pdf · Bài 7"
tags: [function, switch, vector]
starter: |
  P = TinhChuan_Vector([3 -4 0], 2)
functionFiles:
  TinhChuan_Vector.m: |
    function P = TinhChuan_Vector(x, n)
    % n = 1: chuẩn 1; n = 2: chuẩn 2; n = 0: chuẩn vô cùng
    P = 0;
    end
---

## Đề bài
Viết hàm `P = TinhChuan_Vector(x, n)` trong file `TinhChuan_Vector.m` tính chuẩn của vector `x` theo tham số `n` (không dùng hàm `norm`):

- `n = 1`: $\|x\|_1 = \sum |x_i|$
- `n = 2`: $\|x\|_2 = \sqrt{\sum x_i^2}$
- `n = 0`: $\|x\|_\infty = \max |x_i|$

## Kết quả mong đợi
Với `x = [3 -4 0]`: `n = 1 → 7`, `n = 2 → 5`, `n = 0 → 4`.

## Gợi ý 1
Dùng `switch n` với 3 nhánh `case 1`, `case 2`, `case 0`.

## Gợi ý 2
Áp dụng `sum(abs(x))`, `sqrt(sum(x.^2))` và `max(abs(x))`.

## Gợi ý 3
```matlab
function P = TinhChuan_Vector(x, n)
switch n
    case 1, P = sum(abs(x));
    case 2, P = sqrt(sum(x.^2));
    case 0, P = max(abs(x));
end
end
```

## Lời giải
```matlab
P = TinhChuan_Vector([3 -4 0], 2)
```
```matlab
% file: TinhChuan_Vector.m
function P = TinhChuan_Vector(x, n)
switch n
    case 1
        P = sum(abs(x));
    case 2
        P = sqrt(sum(x.^2));
    case 0
        P = max(abs(x));
    otherwise
        P = NaN;
end
end
```

**Đáp án mẫu:** với `[3 -4 0]`, lần lượt trả về `7`, `5`, `4` ứng với `n = 1, 2, 0`.
