---
slug: bt10-da-thuc-taylor
number: 105
title: "Hàm xây dựng đa thức Taylor bậc n bằng symbolic"
topic: func
level: 3
premium: true
source: "BT_10.pdf · Bài 10"
tags: [function, syms, diff, subs, taylor]
starter: |
  syms x
  P_exp = DaThuc_Taylor(exp(x), 4, 0);
  P_sin = DaThuc_Taylor(sin(x), 5, 0);
functionFiles:
  DaThuc_Taylor.m: |
    function P = DaThuc_Taylor(f, n, x0)
    % Tính đa thức Taylor bậc n của biểu thức symbolic f(x) tại x0
    syms x
    P = x;
    end
---

## Đề bài
Viết hàm `P = DaThuc_Taylor(f, n, x0)` trong file `DaThuc_Taylor.m` tính đa thức Taylor bậc `n` của biểu thức symbolic `f` (biến `x`) tại điểm `x0`:

$$P_n(x) = f(x_0) + \sum_{k=1}^{n} \frac{f^{(k)}(x_0)}{k!}(x - x_0)^k$$

Áp dụng trong script chính để tính `P_exp = DaThuc_Taylor(exp(x), 4, 0)` và `P_sin = DaThuc_Taylor(sin(x), 5, 0)`.

## Kết quả mong đợi
`P_exp` tương đương $1 + x + \frac{x^2}{2} + \frac{x^3}{6} + \frac{x^4}{24}$ và `P_sin` tương đương $x - \frac{x^3}{6} + \frac{x^5}{120}$.

## Gợi ý 1
Trong hàm, khai báo `syms x`, khởi tạo `P = subs(f, x, x0);`, rồi lặp `k = 1:n`: lấy đạo hàm `df = diff(f, x, k)`, thế `x0` rồi cộng `subs(df, x, x0) * (x - x0)^k / factorial(k)`.

## Gợi ý 2
Có thể cập nhật dần `df = diff(df, x)` ở mỗi bước `k` thay vì gọi `diff(f, x, k)` từ đầu để nhanh hơn.

## Gợi ý 3
```matlab
function P = DaThuc_Taylor(f, n, x0)
syms x
P = subs(f, x, x0);
df = f;
for k = 1:n
    df = diff(df, x);
    P = P + subs(df, x, x0) * (x - x0)^k / factorial(k);
end
end
```

## Lời giải
```matlab
syms x
P_exp = DaThuc_Taylor(exp(x), 4, 0);
P_sin = DaThuc_Taylor(sin(x), 5, 0);
```
```matlab
% file: DaThuc_Taylor.m
function P = DaThuc_Taylor(f, n, x0)
syms x
P = subs(f, x, x0);
df = f;
for k = 1:n
    df = diff(df, x);
    P = P + subs(df, x, x0) * (x - x0)^k / factorial(k);
end
end
```

**Đáp án:** `P_exp` là khai triển bậc 4 của $e^x$, `P_sin` là khai triển bậc 5 của $\sin(x)$ quanh $x_0 = 0$.
