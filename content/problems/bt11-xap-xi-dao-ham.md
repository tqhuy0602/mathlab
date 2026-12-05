---
slug: bt11-xap-xi-dao-ham
number: 107
title: "Hàm xấp xỉ đạo hàm cấp 1 và cấp 2 bằng sai phân trung tâm"
topic: func
level: 2
source: "BT_11.pdf · Bài 3"
tags: [function, numeric, diff]
starter: |
  f = @(x) x^3 + sin(x);
  d1 = Xapxi_daoham(f, 1, 1, 0.01);
  d2 = Xapxi_daoham(f, 2, 1, 0.01);
functionFiles:
  Xapxi_daoham.m: |
    function df = Xapxi_daoham(f, n, x0, h)
    % n = 1: sai phân trung tâm bậc 1; n = 2: sai phân trung tâm bậc 2
    df = 0;
    end
---

## Đề bài
Viết hàm `df = Xapxi_daoham(f, n, x0, h)` trong file `Xapxi_daoham.m` tính xấp xỉ đạo hàm cấp `n` ($n \in \{1, 2\}$) của hàm `f` tại `x0` với bước `h` theo công thức sai phân trung tâm:

- `n = 1`: $f'_h(x_0) = \frac{f(x_0 + h) - f(x_0 - h)}{2h}$
- `n = 2`: $f''_h(x_0) = \frac{f(x_0 + h) - 2f(x_0) + f(x_0 - h)}{h^2}$

Trong script chính áp dụng với $f(x) = x^3 + \sin(x)$, $x_0 = 1$, $h = 0.01$ lưu vào `d1`, `d2`.

## Kết quả mong đợi
`d1 ≈ 3.5404` (gần $3 + \cos 1 \approx 3.5403$) và `d2 ≈ 5.1585` (gần $6 - \sin 1 \approx 5.1585$).

## Gợi ý 1
Dùng `if n == 1 ... elseif n == 2 ... end` bên trong hàm `Xapxi_daoham`.

## Gợi ý 2
Gọi hàm ẩn danh bình thường: `f(x0 + h)`, `f(x0)`, `f(x0 - h)`.

## Gợi ý 3
```matlab
function df = Xapxi_daoham(f, n, x0, h)
if n == 1
    df = (f(x0 + h) - f(x0 - h)) / (2 * h);
elseif n == 2
    df = (f(x0 + h) - 2 * f(x0) + f(x0 - h)) / h^2;
else
    df = NaN;
end
end
```

## Lời giải
```matlab
f = @(x) x^3 + sin(x);
d1 = Xapxi_daoham(f, 1, 1, 0.01);
d2 = Xapxi_daoham(f, 2, 1, 0.01);
```
```matlab
% file: Xapxi_daoham.m
function df = Xapxi_daoham(f, n, x0, h)
if n == 1
    df = (f(x0 + h) - f(x0 - h)) / (2 * h);
elseif n == 2
    df = (f(x0 + h) - 2 * f(x0) + f(x0 - h)) / h^2;
else
    df = NaN;
end
end
```

**Đáp án:** `d1 ≈ 3.540393`, `d2 ≈ 5.158536`. Sai phân trung tâm có sai số $O(h^2)$, chính xác hơn nhiều so với sai phân tiến $O(h)$.
