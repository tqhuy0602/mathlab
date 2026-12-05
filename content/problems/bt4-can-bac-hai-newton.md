---
slug: bt4-can-bac-hai-newton
number: 58
title: "Tính căn bậc hai bằng công thức lặp Newton"
topic: loop
level: 2
source: "BT_4.pdf · Bài 4"
tags: [while, input, newton]
starter: |
  a = input('Nhap so duong a: ');
  x = 0;
---

## Đề bài
Nhập vào một số thực dương `a` bằng `input`. Tính $\sqrt{a}$ lưu vào biến `x` bằng phương pháp lặp Newton:

$$x_0 = a, \qquad x_{n+1} = \frac{1}{2}\left(x_n + \frac{a}{x_n}\right)$$

Dừng vòng lặp `while` khi $|x_{n+1} - x_n| < 10^{-6}$. Không sử dụng hàm `sqrt`.

## Kết quả mong đợi
`a = 2 → x ≈ 1.414214`; `a = 9 → x = 3`; `a = 25 → x = 5`.

## Gợi ý 1
Khởi tạo `x_old = a; x = 0.5 * (x_old + a / x_old);`, rồi lặp `while abs(x - x_old) >= 1e-6`.

## Gợi ý 2
Cần dùng `abs(x - x_old)` vì sai phân có thể âm.

## Gợi ý 3
```matlab
a = input('Nhap so duong a: ');
x_old = a;
x = 0.5 * (x_old + a / x_old);
while abs(x - x_old) >= 1e-6
    x_old = x;
    x = 0.5 * (x_old + a / x_old);
end
```

## Lời giải
```matlab
a = input('Nhap so duong a: ');
x_old = a;
x = 0.5 * (x_old + a / x_old);
while abs(x - x_old) >= 1e-6
    x_old = x;
    x = 0.5 * (x_old + a / x_old);
end
```

**Đáp án mẫu:** `a = 2 → 1.41421356`, `a = 9 → 3`, `a = 0.25 → 0.5`.

- Phương pháp Newton (Babylonian) hội tụ bậc hai nên chỉ cần vài bước để đạt độ chính xác $10^{-6}$.
