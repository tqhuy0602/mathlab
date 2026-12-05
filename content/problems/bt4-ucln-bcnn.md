---
slug: bt4-ucln-bcnn
number: 57
title: "Tìm ƯCLN và BCNN của hai số nguyên dương"
topic: basic
level: 2
source: "BT_4.pdf · Bài 3"
tags: [while, mod, input]
starter: |
  a = input('Nhap so nguyen duong a: ');
  b = input('Nhap so nguyen duong b: ');
  u = 0;
  v = 0;
---

## Đề bài
Nhập hai số nguyên dương `a`, `b` bằng `input`. Dùng thuật toán Euclid (vòng `while`) tìm ước chung lớn nhất lưu vào `u`, sau đó suy ra bội chung nhỏ nhất $v = \frac{a \cdot b}{u}$ lưu vào `v`. Không sử dụng hàm `gcd` hoặc `lcm`.

## Kết quả mong đợi
Với `a = 12, b = 18`: `u = 6`, `v = 36`.

## Gợi ý 1
Nhớ lưu lại tích ban đầu `p = a * b` (hoặc bản sao `x = a; y = b`) trước khi vòng `while` thay đổi giá trị của `a, b`.

## Gợi ý 2
Thuật toán Euclid: chừng nào `y ~= 0`, đặt `r = mod(x, y); x = y; y = r;`. Sau vòng lặp, `u = x; v = (a * b) / u;`.

## Gợi ý 3
```matlab
a = input('Nhap a: ');
b = input('Nhap b: ');
x = a; y = b;
while y ~= 0
    r = mod(x, y); x = y; y = r;
end
u = x;
v = (a * b) / u;
```

## Lời giải
```matlab
a = input('Nhap so nguyen duong a: ');
b = input('Nhap so nguyen duong b: ');
x = a;
y = b;
while y ~= 0
    r = mod(x, y);
    x = y;
    y = r;
end
u = x;
v = (a * b) / u;
```

**Đáp án mẫu:** `(12, 18) → u = 6, v = 36`; `(7, 13) → u = 1, v = 91`; `(24, 36) → u = 12, v = 72`.

**Lỗi hay gặp:** sửa trực tiếp biến `a, b` trong vòng Euclid rồi dùng lại `a * b / u` lúc `b` đã bằng `0`.
