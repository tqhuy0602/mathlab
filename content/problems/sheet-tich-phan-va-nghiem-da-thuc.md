---
slug: sheet-tich-phan-va-nghiem-da-thuc
number: 140
title: "Diện tích hình phẳng, tích phân Fresnel và nghiệm đa thức bậc 4"
topic: basic
level: 2
source: "Sheet · Chương 5 Bài 18, 24, 26"
tags: [integral, roots, real, max]
starter: |
  % 1. S: diện tích giữa y = x^2 và y = exp(-x) trên [0, 1]
  % 2. I: tích phân cos(x^2) trên [0, 1]
  % 3. r_max: nghiệm thực lớn nhất của P(x) = x^4 - 2*x^2 + 3*x - 2
  S = 0;
  I = 0;
  r_max = 0;
---

## Đề bài
Thực hiện 3 bài toán giải tích số từ Chương 5:

1. Tính diện tích `S` của hình phẳng kẹp giữa $y = x^2$ và $y = e^{-x}$ trên đoạn $[0, 1]$: $S = \int_0^1 |e^{-x} - x^2|\,dx$.
2. Tính tích phân Fresnel `I` $= \int_0^1 \cos(x^2)\,dx$ bằng `integral`.
3. Dùng hàm `roots` tìm tất cả nghiệm của đa thức $P(x) = x^4 - 2x^2 + 3x - 2$ và lưu **nghiệm thực lớn nhất** vào biến `r_max`.

## Kết quả mong đợi
`S ≈ 0.4794`, `I ≈ 0.9045`, `r_max = 1`.

## Gợi ý 1
Vì $y = e^{-x}$ và $y = x^2$ cắt nhau tại một điểm $x_0 \in (0, 1)$, tìm trước `x0 = fzero(@(x) exp(-x) - x.^2, [0 1]);` rồi tách tích phân thành hai đoạn trơn $[0, x_0]$ và $[x_0, 1]$ (tránh điểm gãy đạo hàm của hàm `abs`).

## Gợi ý 2
Ở câu 3, vector hệ số là `[1 0 -2 3 -2]` (nhớ hệ số `0` của $x^3$!). Lọc nghiệm thực bằng `r_real = real(r(abs(imag(r)) < 1e-8));`.

## Gợi ý 3
```matlab
x0 = fzero(@(x) exp(-x) - x.^2, [0 1]);
S = integral(@(x) exp(-x) - x.^2, 0, x0) + integral(@(x) x.^2 - exp(-x), x0, 1);
I = integral(@(x) cos(x.^2), 0, 1);
r = roots([1 0 -2 3 -2]);
r_real = real(r(abs(imag(r)) < 1e-8));
r_max = max(r_real);
```

## Lời giải
```matlab
x0 = fzero(@(x) exp(-x) - x.^2, [0 1]);
S = integral(@(x) exp(-x) - x.^2, 0, x0) + integral(@(x) x.^2 - exp(-x), x0, 1);
I = integral(@(x) cos(x.^2), 0, 1);
r = roots([1 0 -2 3 -2]);
r_real = real(r(abs(imag(r)) < 1e-8));
r_max = max(r_real);
```

**Đáp án:** `x0 ≈ 0.703467`, `S ≈ 0.479398`, `I ≈ 0.904524`, đa thức phân tích thành $(x - 1)(x + 2)(x^2 - x + 1)$ nên có hai nghiệm thực `-2` và `1`, suy ra `r_max = 1`.

**Lỗi hay gặp:** quên tách tích phân tại giao điểm $x_0$ (hoặc quên `abs` khiến hai phần diện tích trái dấu triệt tiêu nhau) và quên hệ số `0` của $x^3$ trong `roots`.
