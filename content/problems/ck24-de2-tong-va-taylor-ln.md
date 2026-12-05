---
slug: ck24-de2-tong-va-taylor-ln
number: 123
title: "Đề 2 (2024–2025): Tổng mũ 3–2 đan xen và xấp xỉ ln(1.1)"
topic: loop
level: 2
source: "Cuối kỳ Đề 2 · 2024–2025"
tags: [for, while, log, taylor]
starter: |
  % a) Tính S = 1^3 + 2^2 + 3^3 + 4^2 + ... + 19^3 + 20^2
  % b) Tìm n nhỏ nhất để |Sn - log(1.1)| < 1e-4
  S = 0;
  n = 0;
---

## Đề bài
Bài 1 — Đề thi cuối kỳ 2024–2025 (Đề 2):

1. Dùng vòng lặp `for` tính tổng:
   $$S = 1^3 + 2^2 + 3^3 + 4^2 + \dots + 19^3 + 20^2$$
   (số lẻ mũ 3, số chẵn mũ 2).
2. Tìm số nguyên dương `n` nhỏ nhất để:
   $$\left|S_n - \ln(1.1)\right| < 10^{-4}, \quad S_n = \sum_{k=1}^{n} \frac{(-1)^{k-1} 0.1^k}{k}$$

## Kết quả mong đợi
`S = 21440` và `n = 3`.

## Gợi ý 1
Ở câu (a), duyệt `k = 1:20`: nếu `mod(k, 2) == 1` cộng `k^3`, ngược lại cộng `k^2`.

## Gợi ý 2
Ở câu (b), nhớ $\ln(1.1)$ trong MATLAB là `log(1.1)`.

## Gợi ý 3
```matlab
S = 0;
for k = 1:20
    if mod(k, 2) == 1, S = S + k^3; else, S = S + k^2; end
end
Sn = 0; n = 0;
while abs(Sn - log(1.1)) >= 1e-4
    n = n + 1; Sn = Sn + (-1)^(n - 1) * 0.1^n / n;
end
```

## Lời giải
```matlab
S = 0;
for k = 1:20
    if mod(k, 2) == 1
        S = S + k^3;
    else
        S = S + k^2;
    end
end

Sn = 0;
n = 0;
while abs(Sn - log(1.1)) >= 1e-4
    n = n + 1;
    Sn = Sn + (-1)^(n - 1) * 0.1^n / n;
end
```

**Đáp án:** `S = 21440` (tổng lẻ mũ 3 là `19900` + tổng chẵn mũ 2 là `1540`), `n = 3` (vì số hạng thứ 4 là $0.1^4 / 4 = 2.5 \times 10^{-5} < 10^{-4}$).
