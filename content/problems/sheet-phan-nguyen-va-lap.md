---
slug: sheet-phan-nguyen-va-lap
number: 135
title: "Hàm tách phần nguyên–thập phân và hàm lặp theo trọng số"
topic: func
level: 2
source: "Sheet · Chương 2 Bài 19 & 21"
tags: [function, fix, nargout, for]
starter: |
  [in, fr] = infr([3.25 -2.75 0 4.5])
  d = rep([1 2], [2 3])
functionFiles:
  infr.m: |
    function [in, fr] = infr(x)
    % Tách phần nguyên (hướng về 0 bằng fix) và phần thập phân fr = x - in
    in = zeros(size(x));
    fr = zeros(size(x));
    end
  rep.m: |
    function d = rep(b, m)
    % Lặp phần tử b(i) đúng m(i) lần
    d = [];
    end
---

## Đề bài
Viết hai file hàm từ Chương 2:

1. `infr.m`: `[in, fr] = infr(x)` nhận mảng số thực `x` và trả về phần nguyên hướng về 0 (`in = fix(x)`) cùng phần thập phân (`fr = x - in`).
2. `rep.m`: `d = rep(b, m)` nhận vector hàng `b` và vector số nguyên không âm `m` cùng độ dài, trả về vector hàng `d` trong đó mỗi `b(i)` được lặp đúng `m(i)` lần.

## Kết quả mong đợi
`infr([3.25 -2.75]) → [3 -2]` và `[0.25 -0.75]`; `rep([1 2], [2 3]) = [1 1 2 2 2]`.

## Gợi ý 1
Hàm `fix(x)` cắt phần thập phân hướng về 0 (nên `fix(-2.75) = -2`, `fr = -0.75`).

## Gợi ý 2
Trong `rep.m`, lặp `i = 1:length(b)` và nối `d = [d, b(i) * ones(1, m(i))];`.

## Gợi ý 3
```matlab
% rep.m
function d = rep(b, m)
d = [];
for i = 1:length(b)
    d = [d, b(i) * ones(1, m(i))];
end
end
```

## Lời giải
```matlab
[in, fr] = infr([3.25 -2.75 0 4.5])
d = rep([1 2], [2 3])
```
```matlab
% file: infr.m
function [in, fr] = infr(x)
in = fix(x);
fr = x - in;
end
```
```matlab
% file: rep.m
function d = rep(b, m)
d = [];
for i = 1:length(b)
    d = [d, b(i) * ones(1, m(i))];
end
end
```

**Đáp án mẫu:** `fix` tách phần nguyên theo hướng về 0 nhất quán cho cả số dương và số âm; `rep` hỗ trợ cả trường hợp `m(i) == 0`.
