---
slug: bt2-chuoi-leibniz-pi
number: 44
title: "Xấp xỉ số pi bằng chuỗi Leibniz"
topic: loop
level: 3
source: "BT2.pdf · Bài 16"
tags: [while, pi, hoi-tu]
starter: |
  % Dùng chuỗi Leibniz tìm n nhỏ nhất sao cho |S - pi| < 1e-4
  n = 0;
  S = 0;
---

## Đề bài
Cho công thức chuỗi Leibniz xấp xỉ $\pi$:

$$S_n = 4 \sum_{k=0}^{n} \frac{(-1)^k}{2k + 1}$$

Dùng vòng lặp `while` tìm số nguyên không âm `n` **nhỏ nhất** để sai số $|S_n - \pi| < 10^{-4}$. Lưu `n` và giá trị xấp xỉ `S` $= S_n$.

## Kết quả mong đợi
`n = 9999` và `S ≈ 3.141493`.

## Gợi ý 1
Bắt đầu từ `n = 0`, `S = 4`, lặp `while abs(S - pi) >= 1e-4`: tăng `n = n + 1` rồi cộng `4 * (-1)^n / (2*n + 1)` vào `S`.

## Gợi ý 2
Không dùng `(-1)^k` cũng có thể đổi dấu biến `dau = -dau` mỗi bước cho nhanh hơn.

## Gợi ý 3
```matlab
n = 0;
S = 4;
while abs(S - pi) >= 1e-4
    n = n + 1;
    S = S + 4 * (-1)^n / (2 * n + 1);
end
```

## Lời giải
```matlab
n = 0;
S = 4;
while abs(S - pi) >= 1e-4
    n = n + 1;
    S = S + 4 * (-1)^n / (2 * n + 1);
end
```

**Đáp án:** `n = 9999`, `S ≈ 3.141493` (chuỗi Leibniz hội tụ chậm theo bậc $O(1/n)$ nên để đạt sai số $10^{-4}$ cần đúng 10.000 số hạng, từ $k = 0$ đến $k = 9999$).

- Mỗi bước tăng `n` lên 1 và cộng số hạng tiếp theo cho đến khi `abs(S - pi) < 1e-4`.
