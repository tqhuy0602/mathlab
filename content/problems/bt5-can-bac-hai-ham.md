---
slug: bt5-can-bac-hai-ham
number: 66
title: "Hàm Can_bac_hai theo công thức lặp Newton"
topic: func
level: 2
source: "BT_5.pdf · Bài 8"
tags: [function, while, newton]
starter: |
  S = Can_bac_hai(2, 1e-6)
functionFiles:
  Can_bac_hai.m: |
    function S = Can_bac_hai(a, ep)
    % Trả về NaN nếu a < 0, 0 nếu a == 0, ngược lại lặp Newton đến sai số ep
    S = 0;
    end
---

## Đề bài
Viết hàm `S = Can_bac_hai(a, ep)` trong file `Can_bac_hai.m` tính $\sqrt{a}$ theo công thức lặp Newton $x_0 = a, x_{n+1} = \frac{1}{2}(x_n + a/x_n)$ cho đến khi $|x_{n+1} - x_n| < \text{ep}$:

- Nếu `a < 0`: trả về `NaN`.
- Nếu `a == 0`: trả về `0`.
- Không dùng hàm `sqrt`.

## Kết quả mong đợi
`Can_bac_hai(2, 1e-6) ≈ 1.414214`, `Can_bac_hai(0, 1e-6) = 0`, `Can_bac_hai(-4, 1e-6) = NaN`.

## Gợi ý 1
Xử lý ngay hai trường hợp biên `if a < 0; S = NaN; return; end` và `if a == 0; S = 0; return; end`.

## Gợi ý 2
Với `a > 0`, lặp `while abs(S - x_old) >= ep`.

## Gợi ý 3
```matlab
function S = Can_bac_hai(a, ep)
if a < 0, S = NaN; return; end
if a == 0, S = 0; return; end
x_old = a;
S = 0.5 * (x_old + a / x_old);
while abs(S - x_old) >= ep
    x_old = S;
    S = 0.5 * (x_old + a / x_old);
end
end
```

## Lời giải
```matlab
S = Can_bac_hai(2, 1e-6)
```
```matlab
% file: Can_bac_hai.m
function S = Can_bac_hai(a, ep)
if a < 0
    S = NaN;
    return;
end
if a == 0
    S = 0;
    return;
end
x_old = a;
S = 0.5 * (x_old + a / x_old);
while abs(S - x_old) >= ep
    x_old = S;
    S = 0.5 * (x_old + a / x_old);
end
end
```

**Đáp án mẫu:** `(2, 1e-6) → 1.414214`, `(9, 1e-8) → 3`, `(0, 1e-6) → 0`, `(-5, 1e-6) → NaN`.

**Lỗi hay gặp:** không tách trường hợp `a == 0` dẫn tới chia `0 / 0 = NaN`.
