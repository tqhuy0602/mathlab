---
slug: bt10-dien-tich-mien-phang
number: 101
title: "Tính diện tích 4 miền phẳng bằng tích phân"
topic: basic
level: 2
source: "BT_10.pdf · Bài 5 · Cuối kỳ 2020"
tags: [integral, integral2, area]
starter: |
  % Tính diện tích 4 miền phẳng A1, A2, A3, A4
  A1 = 0;
  A2 = 0;
  A3 = 0;
  A4 = 0;
---

## Đề bài
Dùng tích phân (`integral` hoặc `integral2`) tính diện tích $A(D) = \iint_D 1\,dA$ của 4 miền phẳng quen thuộc trong đề thi cuối kỳ:

1. `A1`: miền giới hạn bởi $y = 2x^2$ và $y = 1 + x^2$.
2. `A2`: miền giới hạn bởi $y = 2x$ và $y = x^2$.
3. `A3`: miền giới hạn bởi $y = x - 1$ và $y^2 = 2x + 6$.
4. `A4`: miền giới hạn bởi $y = x - 2$ và $x = y^2$.

## Kết quả mong đợi
`A1 = 4/3 ≈ 1.3333`, `A2 = 4/3 ≈ 1.3333`, `A3 = 18`, `A4 = 4.5`.

## Gợi ý 1
Tìm giao điểm hai đường cong làm cận tích phân: (1) $x \in [-1, 1]$; (2) $x \in [0, 2]$; (3) theo $y \in [-2, 4]$ với $x \in [(y^2-6)/2,\ y+1]$; (4) theo $y \in [-1, 2]$ với $x \in [y^2,\ y+2]$.

## Gợi ý 2
Ví dụ miền 1: `A1 = integral(@(x) (1 + x.^2) - 2*x.^2, -1, 1);`.

## Gợi ý 3
```matlab
A1 = integral(@(x) (1 + x.^2) - 2*x.^2, -1, 1);
A2 = integral(@(x) 2*x - x.^2, 0, 2);
A3 = integral(@(y) (y + 1) - (y.^2 - 6)/2, -2, 4);
A4 = integral(@(y) (y + 2) - y.^2, -1, 2);
```

## Lời giải
```matlab
A1 = integral(@(x) (1 + x.^2) - 2 * x.^2, -1, 1);
A2 = integral(@(x) 2 * x - x.^2, 0, 2);
A3 = integral(@(y) (y + 1) - (y.^2 - 6) / 2, -2, 4);
A4 = integral(@(y) (y + 2) - y.^2, -1, 2);
```

**Đáp án:** `A1 = 4/3`, `A2 = 4/3`, `A3 = 18`, `A4 = 9/2 = 4.5`.

- Với các miền có parabol nằm ngang như $x = y^2$ hay $x = (y^2 - 6)/2$, lấy tích phân theo biến $y$ giúp không cần tách miền.
