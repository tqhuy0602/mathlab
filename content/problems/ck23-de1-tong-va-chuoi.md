---
slug: ck23-de1-tong-va-chuoi
number: 119
title: "Đề 1 (2023–2024): Tổng đan xen và ngưỡng chuỗi phân thức"
topic: loop
level: 2
source: "Cuối kỳ Đề 1 · 2023–2024"
tags: [for, while, tong]
starter: |
  % a) Tính S = 1 + 2^2 + 3 + 4^2 + ... + 29 + 30^2
  % b) Tìm n lớn nhất để sum_{k=2}^n 3/(k^2 - 1) < 2.245
  S = 0;
  n = 0;
---

## Đề bài
Thực hiện hai yêu cầu của Bài 1 — Đề thi cuối kỳ 2023–2024:

1. Dùng vòng lặp `for` tính tổng:
   $$S = 1 + 2^2 + 3 + 4^2 + \dots + 29 + 30^2$$
2. Dùng vòng lặp `while` tìm số nguyên dương `n` **lớn nhất** sao cho:
   $$\sum_{k=2}^{n} \frac{3}{k^2 - 1} < 2.245$$

## Kết quả mong đợi
`S = 5185` (gồm tổng lẻ $1+3+\dots+29 = 225$ cộng tổng bình phương chẵn $2^2+4^2+\dots+30^2 = 4960$) và `n` là số nguyên dương lớn nhất dưới ngưỡng `2.245`.

## Gợi ý 1
Ở câu (a), duyệt `k = 1:30`: nếu `k` chẵn thì cộng `k^2`, nếu `k` lẻ thì cộng `k`.

## Gợi ý 2
Ở câu (b), khởi tạo `T = 0; n = 1;`, lặp `while T + 3 / ((n+1)^2 - 1) < 2.245` để tránh cộng vượt ngưỡng `2.245`.

## Gợi ý 3
```matlab
S = 0;
for k = 1:30
    if mod(k, 2) == 0, S = S + k^2; else, S = S + k; end
end
T = 0; n = 1;
while T + 3 / ((n + 1)^2 - 1) < 2.245
    n = n + 1;
    T = T + 3 / (n^2 - 1);
end
```

## Lời giải
```matlab
S = 0;
for k = 1:30
    if mod(k, 2) == 0
        S = S + k^2;
    else
        S = S + k;
    end
end

T = 0;
n = 1;
while T + 3 / ((n + 1)^2 - 1) < 2.245
    n = n + 1;
    T = T + 3 / (n^2 - 1);
end
```

**Đáp án:** `S = 5185`, và vì $\sum_{k=2}^\infty \frac{3}{k^2-1} = \frac{9}{4} = 2.25$, tổng tiến sát `2.245` khi `n = 599`.
