---
slug: bt3-fibonacci-nang-cao
number: 54
title: "Bài toán tổng hợp trên dãy Fibonacci"
topic: loop
level: 2
source: "BT_3.pdf · TH Bài 3"
tags: [for, if, mod, fibonacci]
starter: |
  % Với dãy Fibonacci F(1)=1, F(2)=1, F(n)=F(n-1)+F(n-2)
  S10 = 0;
  n_max = 0;
  S50 = 0;
---

## Đề bài
Cho dãy Fibonacci với $F(1) = 1, F(2) = 1$ và $F(n) = F(n-1) + F(n-2)$ với $n > 2$. Hãy tính:

1. `S10`: tổng 10 số Fibonacci đầu tiên.
2. `n_max`: chỉ số $n$ thỏa mãn $F(n) < 1000$ và $F(n + 1) \ge 1000$.
3. `S50`: tổng các số $F(n)$ với $1 \le n \le 50$ sao cho $F(n)$ **chia hết cho 2 hoặc 5**.

## Kết quả mong đợi
`S10 = 143`, `n_max = 16` ($F(16) = 987, F(17) = 1597$), và `S50` là tổng các số chia hết cho 2 hoặc 5 trong 50 số đầu.

## Gợi ý 1
Sinh trước vector `F` gồm 50 số Fibonacci đầu tiên bằng vòng `for k = 3:50`.

## Gợi ý 2
`S10 = sum(F(1:10))`, `n_max = find(F < 1000, 1, 'last')` (hoặc duyệt vòng lặp), và `S50` cộng các `F(k)` thỏa `mod(F(k), 2) == 0 || mod(F(k), 5) == 0`.

## Gợi ý 3
```matlab
F = zeros(1, 50);
F(1) = 1; F(2) = 1;
for k = 3:50
    F(k) = F(k - 1) + F(k - 2);
end
S10 = sum(F(1:10));
...
```

## Lời giải
```matlab
F = zeros(1, 50);
F(1) = 1;
F(2) = 1;
for k = 3:50
    F(k) = F(k - 1) + F(k - 2);
end

S10 = sum(F(1:10));

n_max = 1;
while F(n_max + 1) < 1000
    n_max = n_max + 1;
end

S50 = 0;
for k = 1:50
    if mod(F(k), 2) == 0 || mod(F(k), 5) == 0
        S50 = S50 + F(k);
    end
end
```

**Đáp án:** `S10 = 143`, `n_max = 16` ($F(16)=987 < 1000 \le 1597 = F(17)$), và `S50` tính trên toàn bộ 50 phần tử đầu.

**Lỗi hay gặp:** cộng trùng hai lần những số chia hết cho cả 2 và 5 (tức chia hết cho 10) nếu viết hai câu lệnh `if` rời thay vì `||`.
