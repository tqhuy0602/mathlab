---
slug: bt2-day-so-hoi-tu
number: 39
title: "Tìm chỉ số hội tụ của dãy số truy hồi"
topic: loop
level: 2
source: "BT2.pdf · Bài 11"
tags: [while, abs, hoi-tu]
starter: |
  % Xét u_n = 3/5 + (2/5)*(-1/4)^n (n >= 0)
  % Tìm n_eps nhỏ nhất >= 1 thỏa |u_n - u_{n-1}| < 1e-3 và giá trị u_eps
  n_eps = 0;
  u_eps = 0;
---

## Đề bài
Xét dãy số với $n = 0, 1, 2, \dots$:

$$u_n = \frac{3}{5} + \frac{2}{5}\left(-\frac{1}{4}\right)^n$$

Dùng vòng lặp `while` tìm chỉ số nguyên dương đầu tiên `n_eps` ($n_\varepsilon \ge 1$) và giá trị tương ứng `u_eps` $= u_{n_\varepsilon}$ thỏa mãn:

$$|u_{n_\varepsilon} - u_{n_\varepsilon - 1}| < 10^{-3}$$

## Kết quả mong đợi
`n_eps = 6` và `u_eps ≈ 0.600098`.

## Gợi ý 1
Tính $u_0 = 1$, $u_1 = 0.5$, rồi tăng dần `n` trong vòng `while abs(u_curr - u_prev) >= 1e-3`.

## Gợi ý 2
Ở mỗi bước, gán `u_prev = u_curr`, tăng `n = n + 1`, và tính `u_curr = 3/5 + (2/5)*(-1/4)^n`.

## Gợi ý 3
```matlab
u_prev = 1;
n_eps = 1;
u_eps = 3/5 + (2/5) * (-1/4)^n_eps;
while abs(u_eps - u_prev) >= 1e-3
    u_prev = u_eps;
    n_eps = n_eps + 1;
    u_eps = 3/5 + (2/5) * (-1/4)^n_eps;
end
```

## Lời giải
```matlab
u_prev = 1;
n_eps = 1;
u_eps = 3/5 + (2/5) * (-1/4)^n_eps;
while abs(u_eps - u_prev) >= 1e-3
    u_prev = u_eps;
    n_eps = n_eps + 1;
    u_eps = 3/5 + (2/5) * (-1/4)^n_eps;
end
```

**Đáp án:** `n_eps = 6`, `u_eps ≈ 0.600098`.

- Ta có $|u_n - u_{n-1}| = \frac{1}{2} \cdot 4^{-(n-1)}$: với $n = 5$ là $\frac{1}{512} \approx 0.001953 \ge 10^{-3}$, đến $n = 6$ giảm xuống $\frac{1}{2048} \approx 0.000488 < 10^{-3}$ nên vòng lặp dừng tại `n_eps = 6`.
