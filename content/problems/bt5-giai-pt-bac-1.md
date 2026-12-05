---
slug: bt5-giai-pt-bac-1
number: 62
title: "Hàm giải phương trình bậc nhất ax + b = 0"
topic: func
level: 1
source: "BT_5.pdf · Bài 3"
tags: [function, if, nargout]
starter: |
  [x, n] = Giai_PT_Bac_1(2, -6)
functionFiles:
  Giai_PT_Bac_1.m: |
    function [x, n] = Giai_PT_Bac_1(a, b)
    % Trả về nghiệm x và số nghiệm n (0, 1 hoặc Inf)
    x = NaN;
    n = 0;
    end
---

## Đề bài
Viết hàm `[x, n] = Giai_PT_Bac_1(a, b)` trong file `Giai_PT_Bac_1.m` giải phương trình bậc nhất $ax + b = 0$:

- Nếu $a \ne 0$: phương trình có 1 nghiệm, trả về `x = -b / a` và `n = 1`.
- Nếu $a = 0$ và $b = 0$: vô số nghiệm, trả về `x = NaN` và `n = Inf`.
- Nếu $a = 0$ và $b \ne 0$: vô nghiệm, trả về `x = NaN` và `n = 0`.

## Kết quả mong đợi
`(2, -6) → [3, 1]`; `(0, 5) → [NaN, 0]`; `(0, 0) → [NaN, Inf]`.

## Gợi ý 1
Xét `if a ~= 0` trước; trong nhánh `else` xét tiếp `if b == 0` để phân biệt vô số nghiệm và vô nghiệm.

## Gợi ý 2
Dùng hằng số có sẵn `NaN` và `Inf` của MATLAB.

## Gợi ý 3
```matlab
function [x, n] = Giai_PT_Bac_1(a, b)
if a ~= 0
    x = -b / a; n = 1;
elseif b == 0
    x = NaN; n = Inf;
else
    x = NaN; n = 0;
end
end
```

## Lời giải
```matlab
[x, n] = Giai_PT_Bac_1(2, -6)
```
```matlab
% file: Giai_PT_Bac_1.m
function [x, n] = Giai_PT_Bac_1(a, b)
if a ~= 0
    x = -b / a;
    n = 1;
elseif b == 0
    x = NaN;
    n = Inf;
else
    x = NaN;
    n = 0;
end
end
```

**Đáp án mẫu:** `(2, -6) → x = 3, n = 1`; `(0, 0) → x = NaN, n = Inf`; `(0, 5) → x = NaN, n = 0`.

**Lỗi hay gặp:** quên kiểm tra `a == 0` trước khi chia `-b / a`.
