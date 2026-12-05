---
slug: ck24-de1-tong-va-taylor-e
number: 121
title: "Đề 1 (2024–2025): Tổng bậc 2–3 đan xen và xấp xỉ e^0.1"
topic: loop
level: 2
source: "Cuối kỳ Đề 1 · 2024–2025"
tags: [for, while, taylor]
starter: |
  % a) Tính S = 1^2 + 2^3 + 3^2 + 4^3 + ... + 29^2 + 30^3
  % b) Tìm n nhỏ nhất để |Sn - exp(0.1)| < 1e-4
  S = 0;
  n = 0;
---

## Đề bài
Bài 1 — Đề thi cuối kỳ 2024–2025 (Đề 1):

1. Dùng vòng lặp `for` tính tổng:
   $$S = 1^2 + 2^3 + 3^2 + 4^3 + \dots + 29^2 + 30^3$$
   (số lẻ mũ 2, số chẵn mũ 3).
2. Tìm số nguyên dương `n` nhỏ nhất để:
   $$\left|S_n - e^{0.1}\right| < 10^{-4}, \quad S_n = 1 + \frac{0.1^1}{1!} + \frac{0.1^2}{2!} + \dots + \frac{0.1^n}{n!}$$

## Kết quả mong đợi
`S` là tổng đan xen mũ 2 và mũ 3 từ 1 đến 30; `n = 3` (vì $\frac{0.1^3}{6} \approx 1.67\times 10^{-4}$ còn $\frac{0.1^4}{24} \approx 4.2\times 10^{-6}$).

## Gợi ý 1
Ở câu (a), duyệt `k = 1:30`: nếu `mod(k, 2) == 1` cộng `k^2`, ngược lại cộng `k^3`.

## Gợi ý 2
Ở câu (b), khởi tạo `Sn = 1; n = 0;`, lặp `while abs(Sn - exp(0.1)) >= 1e-4` tăng `n` và cộng `0.1^n / factorial(n)`.

## Gợi ý 3
```matlab
S = 0;
for k = 1:30
    if mod(k, 2) == 1, S = S + k^2; else, S = S + k^3; end
end
Sn = 1; n = 0;
while abs(Sn - exp(0.1)) >= 1e-4
    n = n + 1; Sn = Sn + 0.1^n / factorial(n);
end
```

## Lời giải
```matlab
S = 0;
for k = 1:30
    if mod(k, 2) == 1
        S = S + k^2;
    else
        S = S + k^3;
    end
end

Sn = 1;
n = 0;
while abs(Sn - exp(0.1)) >= 1e-4
    n = n + 1;
    Sn = Sn + 0.1^n / factorial(n);
end
```

**Đáp án:** `S = 119695`, `n = 3`.
