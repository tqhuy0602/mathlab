---
slug: bt10-ma-tran-jacobi
number: 102
title: "Tính các phần tử ma trận Jacobi bằng symbolic"
topic: symbolic
level: 3
premium: true
source: "BT_10.pdf · Bài 6 · Đề 1 2024–2025"
tags: [syms, diff, jacobian]
starter: |
  syms x y z
  u1 = sin(x) + cos(y);
  u2 = x^2 + 3*x - 4;
  u3 = log(x) + y^2 + z;
  % Tính 9 phần tử J11..J33 của ma trận Jacobi
---

## Đề bài
Cho trường vector 3 biến $u(x, y, z) = [u_1, u_2, u_3]$ với:

- $u_1 = \sin(x) + \cos(y)$
- $u_2 = x^2 + 3x - 4$
- $u_3 = \ln(x) + y^2 + z$

Dùng `syms x y z` và `diff` tính toàn bộ 9 phần tử của ma trận Jacobi $J_{ij} = \frac{\partial u_i}{\partial x_j}$ lưu vào `J11, J12, J13, J21, J22, J23, J31, J32, J33`.

## Kết quả mong đợi
Hàng 1: `cos(x), -sin(y), 0`; hàng 2: `2x + 3, 0, 0`; hàng 3: `1/x, 2y, 1`.

## Gợi ý 1
Mỗi hàng của ma trận Jacobi là gradient của một thành phần $u_i$ theo 3 biến `x, y, z`.

## Gợi ý 2
Ví dụ `J11 = diff(u1, x); J12 = diff(u1, y); J13 = diff(u1, z);`.

## Gợi ý 3
```matlab
syms x y z
u1 = sin(x) + cos(y); u2 = x^2 + 3*x - 4; u3 = log(x) + y^2 + z;
J11 = diff(u1, x); J12 = diff(u1, y); J13 = diff(u1, z);
J21 = diff(u2, x); J22 = diff(u2, y); J23 = diff(u2, z);
J31 = diff(u3, x); J32 = diff(u3, y); J33 = diff(u3, z);
```

## Lời giải
```matlab
syms x y z
u1 = sin(x) + cos(y);
u2 = x^2 + 3*x - 4;
u3 = log(x) + y^2 + z;
J11 = diff(u1, x); J12 = diff(u1, y); J13 = diff(u1, z);
J21 = diff(u2, x); J22 = diff(u2, y); J23 = diff(u2, z);
J31 = diff(u3, x); J32 = diff(u3, y); J33 = diff(u3, z);
```

**Đáp án:** câu 2a Đề 1 cuối kỳ 2024–2025. Ma trận Jacobi có 3 hàng ứng với 3 thành phần của `u` và 3 cột ứng với đạo hàm riêng theo `x, y, z`.
