---
slug: bt10-tich-phan-suy-rong-gauss
number: 104
title: "Tính tích phân suy rộng trên miền vô hạn bằng integral"
topic: basic
level: 2
source: "BT_10.pdf · Bài 8"
tags: [integral, Inf, exp]
starter: |
  % Tính tích phân suy rộng I1 và I2 bằng integral
  I1 = 0;
  I2 = 0;
---

## Đề bài
Sử dụng hàm `integral` với cận vô cùng `-Inf`, `Inf` để tính hai tích phân suy rộng sau:

1. $I_1 = \int_{-\infty}^{\infty} e^{-x^2}\,dx$
2. $I_2 = \int_{0}^{\infty} e^{-x}\,dx$

## Kết quả mong đợi
`I1 = sqrt(pi) ≈ 1.772454` và `I2 = 1`.

## Gợi ý 1
MATLAB hỗ trợ truyền trực tiếp `-Inf` và `Inf` làm cận của `integral`.

## Gợi ý 2
Nhớ viết hàm ẩn danh với `.^`: `@(x) exp(-x.^2)`.

## Gợi ý 3
```matlab
I1 = integral(@(x) exp(-x.^2), -Inf, Inf);
I2 = integral(@(x) exp(-x), 0, Inf);
```

## Lời giải
```matlab
I1 = integral(@(x) exp(-x.^2), -Inf, Inf);
I2 = integral(@(x) exp(-x), 0, Inf);
```

**Đáp án:** `I1 = sqrt(pi) ≈ 1.77245385`, `I2 = 1`.

- Tích phân Gauss $I_1 = \sqrt{\pi}$ không có nguyên hàm sơ cấp, nhưng `integral` tính chính xác tới hơn 10 chữ số nhờ đổi biến ánh xạ miền vô hạn về đoạn hữu hạn.
