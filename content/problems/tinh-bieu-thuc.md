---
slug: tinh-bieu-thuc
number: 2
title: Tính giá trị biểu thức toán học
topic: basic
level: 1
source: "Slide chương 1"
tags: [sqrt, exp, log, sin, cos]
starter: |
  % Tính giá trị các biểu thức A, B, C
  A = 0;
  B = 0;
  C = 0;
---

## Đề bài
Viết chương trình MATLAB tính giá trị các biểu thức sau và lưu vào đúng tên biến `A`, `B`, `C`:

- $A = \sqrt{3^2 + 4^2} + \sin\!\left(\frac{\pi}{6}\right)$
- $B = \frac{e^2 - 1}{\ln(10) + 1}$
- $C = \cos^2\!\left(\frac{\pi}{3}\right) + \log_{10}(1000)$

## Kết quả mong đợi
- `A = 5.5`
- `B ≈ 1.9346`
- `C = 3.25`

## Gợi ý 1
Trong MATLAB, $\ln(x)$ là hàm `log(x)`, còn $\log_{10}(x)$ là hàm `log10(x)`, và $e^x$ là `exp(x)`.

## Gợi ý 2
Dùng các hàm `sqrt`, `sin`, `cos`, `exp`, `log`, `log10` cùng hằng số `pi`.

## Gợi ý 3
```matlab
A = sqrt(3^2 + 4^2) + sin(pi / 6);
B = (exp(2) - 1) / (log(10) + 1);
C = ...;
```

## Lời giải
```matlab
A = sqrt(3^2 + 4^2) + sin(pi / 6);
B = (exp(2) - 1) / (log(10) + 1);
C = cos(pi / 3)^2 + log10(1000);
```

**Đáp án:** `A = 5.5`, `B ≈ 1.934562`, `C = 3.25`.

- Dòng 1: `sqrt(3^2 + 4^2)` bằng `5`, `sin(pi/6)` bằng `0.5`, nên `A = 5.5`.
- Dòng 2: `exp(2)` là $e^2$, `log(10)` là logarit tự nhiên $\ln(10)$; cần ngoặc bao tử số và mẫu số.
- Dòng 3: `cos(pi/3)^2` bằng `0.25` và `log10(1000)` bằng `3`, nên `C = 3.25`.

**Lỗi hay gặp:**
- Nhầm `log(10)` với $\log_{10}(10)$ (trong MATLAB `log` là $\ln$, phải dùng `log10` cho cơ số 10).
- Thiếu ngoặc ở tử số hoặc mẫu số của `B`, dẫn đến sai thứ tự ưu tiên phép chia.
