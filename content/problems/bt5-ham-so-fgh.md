---
slug: bt5-ham-so-fgh
number: 61
title: "Bộ ba hàm toán học HamSo_f, HamSo_g, HamSo_h"
topic: func
level: 1
source: "BT_5.pdf · Bài 2"
tags: [function, dot-operator, sin, cos]
starter: |
  x = 4;
  f = HamSo_f(x)
  g = HamSo_g(x)
  h = HamSo_h(x)
functionFiles:
  HamSo_f.m: |
    function f = HamSo_f(x)
    f = 0;
    end
  HamSo_g.m: |
    function g = HamSo_g(x)
    g = 0;
    end
  HamSo_h.m: |
    function h = HamSo_h(x)
    h = 0;
    end
---

## Đề bài
Viết ba file hàm `HamSo_f.m`, `HamSo_g.m`, `HamSo_h.m` (hỗ trợ cả số vô hướng và vector bằng toán tử từng phần tử `.* ./ .^`) tính các hàm:

- $f(x) = \frac{\sqrt{x} - 2}{\pi} \sin(10\pi x)$
- $g(x) = x - \frac{\cos(x) - \sin(x)}{\sin(x) + \cos(x)}$
- $h(x) = \frac{1}{10}\left(x - \frac{x^{3/2}}{10}\right)^2$

## Kết quả mong đợi
Tại `x = 4`: `f = 0`, `g ≈ 4.1036`, `h = 1.024`.

## Gợi ý 1
Dùng `sqrt(x)`, `.*` và `./`, `.^` để mỗi hàm chạy được với cả vector đầu vào.

## Gợi ý 2
Chú ý dấu ngoặc ở tử và mẫu của `HamSo_g` và bình phương toàn cụm `(x - x.^(3/2)/10).^2` ở `HamSo_h`.

## Gợi ý 3
```matlab
% HamSo_f.m
function f = HamSo_f(x)
f = ((sqrt(x) - 2) / pi) .* sin(10 * pi * x);
end
```

## Lời giải
```matlab
x = 4;
f = HamSo_f(x)
g = HamSo_g(x)
h = HamSo_h(x)
```
```matlab
% file: HamSo_f.m
function f = HamSo_f(x)
f = ((sqrt(x) - 2) / pi) .* sin(10 * pi * x);
end
```
```matlab
% file: HamSo_g.m
function g = HamSo_g(x)
g = x - (cos(x) - sin(x)) ./ (sin(x) + cos(x));
end
```
```matlab
% file: HamSo_h.m
function h = HamSo_h(x)
h = (1 / 10) * (x - (x.^(3/2)) / 10).^2;
end
```

**Đáp án mẫu:** cả 3 hàm nhận cả số vô hướng và vector nhờ các toán tử từng phần tử `.*`, `./`, `.^`.
