---
slug: bt5-giai-pt-bac-2
number: 63
title: "Hàm giải phương trình bậc hai gọi hàm bậc nhất"
topic: func
level: 2
source: "BT_5.pdf · Bài 4"
tags: [function, if, nargout]
starter: |
  [x1, x2] = Giai_PT_Bac_2(1, -5, 6)
functionFiles:
  Giai_PT_Bac_1.m: |
    function [x, n] = Giai_PT_Bac_1(a, b)
    if a ~= 0
        x = -b / a; n = 1;
    elseif b == 0
        x = NaN; n = Inf;
    else
        x = NaN; n = 0;
    end
    end
  Giai_PT_Bac_2.m: |
    function [x1, x2] = Giai_PT_Bac_2(a, b, c)
    % Giải ax^2 + bx + c = 0 (sắp x1 <= x2 nếu có nghiệm thực)
    x1 = NaN;
    x2 = NaN;
    end
---

## Đề bài
Viết hàm `[x1, x2] = Giai_PT_Bac_2(a, b, c)` trong file `Giai_PT_Bac_2.m` giải phương trình $ax^2 + bx + c = 0$ trên tập số thực:

- Nếu $a = 0$: gọi `[x, ~] = Giai_PT_Bac_1(b, c)` rồi gán `x1 = x; x2 = NaN;`.
- Nếu $a \ne 0$: tính $\Delta = b^2 - 4ac$:
  - $\Delta < 0$: trả về `x1 = NaN; x2 = NaN;`.
  - $\Delta = 0$: trả về nghiệm kép `x1 = -b/(2*a); x2 = x1;`.
  - $\Delta > 0$: trả về hai nghiệm thực theo thứ tự tăng dần `x1 <= x2`.

## Kết quả mong đợi
`(1, -5, 6) → [2, 3]`; `(1, -2, 1) → [1, 1]`; `(1, 0, 4) → [NaN, NaN]`; `(0, 2, -8) → [4, NaN]`.

## Gợi ý 1
Khi $a < 0$, chú ý `(-b - sqrt(d)) / (2*a)` lại lớn hơn `(-b + sqrt(d)) / (2*a)`, nên dùng `sort([r1 r2])` để luôn đảm bảo `x1 <= x2`.

## Gợi ý 2
Gọi `[x1, ~] = Giai_PT_Bac_1(b, c); x2 = NaN;` trong nhánh `a == 0`.

## Gợi ý 3
```matlab
function [x1, x2] = Giai_PT_Bac_2(a, b, c)
if a == 0
    [x1, ~] = Giai_PT_Bac_1(b, c);
    x2 = NaN;
    return;
end
d = b^2 - 4*a*c;
if d < 0, x1 = NaN; x2 = NaN;
elseif d == 0, x1 = -b / (2*a); x2 = x1;
else
    r = sort([(-b - sqrt(d))/(2*a), (-b + sqrt(d))/(2*a)]);
    x1 = r(1); x2 = r(2);
end
end
```

## Lời giải
```matlab
[x1, x2] = Giai_PT_Bac_2(1, -5, 6)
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
```matlab
% file: Giai_PT_Bac_2.m
function [x1, x2] = Giai_PT_Bac_2(a, b, c)
if a == 0
    [x1, ~] = Giai_PT_Bac_1(b, c);
    x2 = NaN;
    return;
end
d = b^2 - 4 * a * c;
if d < 0
    x1 = NaN;
    x2 = NaN;
elseif d == 0
    x1 = -b / (2 * a);
    x2 = x1;
else
    r = sort([(-b - sqrt(d)) / (2 * a), (-b + sqrt(d)) / (2 * a)]);
    x1 = r(1);
    x2 = r(2);
end
end
```

**Đáp án mẫu:** `(1, -5, 6) → [2, 3]`, `(-1, 5, -6) → [2, 3]`, `(1, -2, 1) → [1, 1]`, `(1, 0, 4) → [NaN, NaN]`, `(0, 2, -8) → [4, NaN]`.

**Lỗi hay gặp:** quên `sort` khiến `x1 > x2` khi `a < 0`, hoặc viết `-b / 2 * a` thiếu ngoặc `(2 * a)`.
