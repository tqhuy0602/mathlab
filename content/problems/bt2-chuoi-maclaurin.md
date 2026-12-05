---
slug: bt2-chuoi-maclaurin
number: 45
title: "Độ chính xác chuỗi Maclaurin cho exp, sin, cos"
topic: loop
level: 3
premium: true
source: "BT2.pdf · Bài 17"
tags: [while, maclaurin, hoi-tu]
starter: |
  x = 1;
  % Tìm n_exp, n_sin, n_cos nhỏ nhất để sai số < 1e-6 tại x = 1
  n_exp = 0;
  n_sin = 0;
  n_cos = 0;
---

## Đề bài
Với $x = 1$, xét 3 khai triển chuỗi Maclaurin:

- $e^x \approx \sum_{k=0}^{n} \frac{x^k}{k!}$
- $\sin(x) \approx \sum_{k=0}^{n} \frac{(-1)^k x^{2k+1}}{(2k+1)!}$
- $\cos(x) \approx \sum_{k=0}^{n} \frac{(-1)^k x^{2k}}{(2k)!}$

Dùng vòng lặp `while` tìm các chỉ số nguyên không âm nhỏ nhất `n_exp`, `n_sin`, `n_cos` sao cho sai số tuyệt đối so với `exp(x)`, `sin(x)`, `cos(x)` nhỏ hơn $10^{-6}$.

## Kết quả mong đợi
`n_exp = 9`, `n_sin = 4`, `n_cos = 4`.

## Gợi ý 1
Với mỗi hàm, bắt đầu từ `k = 0`, tính tổng ban đầu `S` ứng với số hạng `k = 0`, rồi lặp `while abs(S - gia_tri_dung) >= 1e-6`.

## Gợi ý 2
Dùng `factorial(k)`, `factorial(2*k+1)`, `factorial(2*k)` hoặc cập nhật số hạng truy hồi.

## Gợi ý 3
```matlab
x = 1;
n_exp = 0; S = 1;
while abs(S - exp(x)) >= 1e-6
    n_exp = n_exp + 1;
    S = S + x^n_exp / factorial(n_exp);
end
```

## Lời giải
```matlab
x = 1;

n_exp = 0;
Se = 1;
while abs(Se - exp(x)) >= 1e-6
    n_exp = n_exp + 1;
    Se = Se + x^n_exp / factorial(n_exp);
end

n_sin = 0;
Ss = x;
while abs(Ss - sin(x)) >= 1e-6
    n_sin = n_sin + 1;
    Ss = Ss + (-1)^n_sin * x^(2*n_sin + 1) / factorial(2*n_sin + 1);
end

n_cos = 0;
Sc = 1;
while abs(Sc - cos(x)) >= 1e-6
    n_cos = n_cos + 1;
    Sc = Sc + (-1)^n_cos * x^(2*n_cos) / factorial(2*n_cos);
end
```

**Đáp án:** tại $x = 1$ với ngưỡng sai số $10^{-6}$, ta được `n_exp = 9`, `n_sin = 4`, `n_cos = 4`.

- Chuỗi $\sin(x)$ và $\cos(x)$ đan dấu và tăng bậc theo $2k$, nên hội tụ nhanh hơn nhiều so với $e^x$.
