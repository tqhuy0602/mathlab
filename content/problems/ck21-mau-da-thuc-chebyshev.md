---
slug: ck21-mau-da-thuc-chebyshev
number: 129
title: "Mẫu đề 1 (2021–2022): Hàm đa thức Chebyshev bằng symbolic"
topic: func
level: 3
premium: true
source: "Mẫu đề 1 · 2021–2022"
tags: [function, syms, expand, for, chebyshev]
starter: |
  T2 = ChebT(2);
  T3 = ChebT(3);
  T4 = ChebT(4);
  T5 = ChebT(5);
functionFiles:
  ChebT.m: |
    function T = ChebT(n)
    % Đa thức Chebyshev bậc n theo biến symbolic x
    syms x
    T = x;
    end
---

## Đề bài
Câu 2 — Đề thi thử 2021–2022: viết hàm `T = ChebT(n)` trong file `ChebT.m` trả về **biểu thức symbolic** (theo `syms x`) của đa thức Chebyshev bậc $n \ge 0$:

$$T_0(x) = 1, \quad T_1(x) = x, \quad T_n(x) = 2x T_{n-1}(x) - T_{n-2}(x) \quad (n \ge 2)$$

Áp dụng trong script chính để tính `T2`, `T3`, `T4`, `T5`.

## Kết quả mong đợi
$T_2 = 2x^2 - 1$, $T_3 = 4x^3 - 3x$, $T_4 = 8x^4 - 8x^2 + 1$, $T_5 = 16x^5 - 20x^3 + 5x$.

## Gợi ý 1
Trong `ChebT.m`, khai báo `syms x`. Xử lý `n == 0` trả về `sym(1)`, `n == 1` trả về `x`.

## Gợi ý 2
Với `n >= 2`, lặp `k = 2:n` cập nhật `Tk = expand(2*x*T1 - T0); T0 = T1; T1 = Tk;`.

## Gợi ý 3
```matlab
function T = ChebT(n)
syms x
if n == 0, T = sym(1); return; end
if n == 1, T = x; return; end
T0 = sym(1); T1 = x;
for k = 2:n
    T = expand(2 * x * T1 - T0);
    T0 = T1; T1 = T;
end
end
```

## Lời giải
```matlab
T2 = ChebT(2);
T3 = ChebT(3);
T4 = ChebT(4);
T5 = ChebT(5);
```
```matlab
% file: ChebT.m
function T = ChebT(n)
syms x
if n == 0
    T = sym(1);
    return;
end
if n == 1
    T = x;
    return;
end
T0 = sym(1);
T1 = x;
for k = 2:n
    T = expand(2 * x * T1 - T0);
    T0 = T1;
    T1 = T;
end
end
```

**Đáp án:** `T2 = 2x^2 - 1`, `T3 = 4x^3 - 3x`, `T4 = 8x^4 - 8x^2 + 1`, `T5 = 16x^5 - 20x^3 + 5x`. Dùng `expand` ở mỗi bước giúp giữ biểu thức gọn, không bị phình cây biểu thức.
