---
slug: bt10-dao-ham-bac-cao
number: 99
title: "Đạo hàm bậc 1, 2, 3 bằng symbolic"
topic: symbolic
level: 1
source: "BT_10.pdf · Bài 1"
tags: [syms, diff]
starter: |
  syms x
  f = x^3 - x^2 - 6*x + 2;
  g = cos(2*x);
  % Tính df1, df2, df3 cho f và dg1, dg2, dg3 cho g
---

## Đề bài
Khai báo `syms x`, cho $f(x) = x^3 - x^2 - 6x + 2$ và $g(x) = \cos(2x)$. Dùng hàm `diff` tính:

- Đạo hàm cấp 1, 2, 3 của `f` lưu vào `df1`, `df2`, `df3`.
- Đạo hàm cấp 1, 2, 3 của `g` lưu vào `dg1`, `dg2`, `dg3`.

## Kết quả mong đợi
`df1 = 3x^2 - 2x - 6`, `df2 = 6x - 2`, `df3 = 6`; `dg1 = -2 sin(2x)`, `dg2 = -4 cos(2x)`, `dg3 = 8 sin(2x)`.

## Gợi ý 1
Cú pháp đạo hàm bậc `n` theo biến `x`: `diff(f, x, n)`.

## Gợi ý 2
Có thể tính trực tiếp `diff(f, x, 1)`, `diff(f, x, 2)`, `diff(f, x, 3)`.

## Gợi ý 3
```matlab
syms x
f = x^3 - x^2 - 6*x + 2; g = cos(2*x);
df1 = diff(f, x); df2 = diff(f, x, 2); df3 = diff(f, x, 3);
dg1 = diff(g, x); dg2 = diff(g, x, 2); dg3 = diff(g, x, 3);
```

## Lời giải
```matlab
syms x
f = x^3 - x^2 - 6*x + 2;
g = cos(2*x);
df1 = diff(f, x);
df2 = diff(f, x, 2);
df3 = diff(f, x, 3);
dg1 = diff(g, x);
dg2 = diff(g, x, 2);
dg3 = diff(g, x, 3);
```

**Đáp án:** `df3 = 6` là hằng số vì $f$ là đa thức bậc 3; còn đạo hàm của $\cos(2x)$ nhân thêm thừa số $2$ sau mỗi lần lấy đạo hàm.
