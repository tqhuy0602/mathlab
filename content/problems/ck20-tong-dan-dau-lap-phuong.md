---
slug: ck20-tong-dan-dau-lap-phuong
number: 126
title: "Đề 6 & 8 (2020–2021): Tổng đan dấu và ngưỡng chuỗi lập phương"
topic: loop
level: 2
source: "Cuối kỳ Đề 6 & 8 · 2020–2021"
tags: [for, while, tong]
starter: |
  % a) S1 = 1^3 - 2^3 + 3^3 - ... + 9^3 - 10^3
  % b) S2 = 1 - 2 + 3 - 4 + ... + 9 - 10
  % c) n_min nhỏ nhất để sum_{k=1}^n k^3/(k^3 + 1) >= 10
  S1 = 0;
  S2 = 0;
  n_min = 0;
---

## Đề bài
Tổng hợp Bài 1 từ Đề 6 và Đề 8 cuối kỳ 2020–2021:

1. Tính $S_1 = 1^3 - 2^3 + 3^3 - 4^3 + \dots + 9^3 - 10^3 = \sum_{k=1}^{10} (-1)^{k-1} k^3$.
2. Tính tổng đan dấu $S_2 = 1 - 2 + 3 - 4 + \dots + 9 - 10 = \sum_{k=1}^{10} (-1)^{k-1} k$.
3. Tìm `n_min` nguyên dương nhỏ nhất sao cho:
   $$\sum_{k=1}^{n} \frac{k^3}{k^3 + 1} \ge 10$$

## Kết quả mong đợi
`S1 = -575`, `S2 = -5`, và `n_min = 11`.

## Gợi ý 1
Ở $S_1$ và $S_2$, dấu đan xen là `(-1)^(k - 1)` (dương khi `k` lẻ, âm khi `k` chẵn).

## Gợi ý 2
Ở câu 3, lặp `while T < 10` với `n_min = n_min + 1; T = T + n_min^3 / (n_min^3 + 1);`.

## Gợi ý 3
```matlab
S1 = 0; S2 = 0;
for k = 1:10
    S1 = S1 + (-1)^(k - 1) * k^3;
    S2 = S2 + (-1)^(k - 1) * k;
end
T = 0; n_min = 0;
while T < 10
    n_min = n_min + 1;
    T = T + n_min^3 / (n_min^3 + 1);
end
```

## Lời giải
```matlab
S1 = 0;
S2 = 0;
for k = 1:10
    S1 = S1 + (-1)^(k - 1) * k^3;
    S2 = S2 + (-1)^(k - 1) * k;
end

T = 0;
n_min = 0;
while T < 10
    n_min = n_min + 1;
    T = T + n_min^3 / (n_min^3 + 1);
end
```

**Đáp án:** `S1 = -575`, `S2 = -5`, `n_min = 11` (tổng 10 số hạng đầu là `9.364`, cộng số hạng thứ 11 được `10.363 >= 10`).
