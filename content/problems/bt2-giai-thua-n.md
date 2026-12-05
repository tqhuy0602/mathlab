---
slug: bt2-giai-thua-n
number: 29
title: "Tính n! theo dữ liệu nhập bằng vòng for"
topic: loop
level: 1
source: "BT2.pdf · Bài 1"
tags: [for, input, giai-thua]
starter: |
  n = input('Nhap so nguyen khong am n: ');
  P = 0;
---

## Đề bài
Nhập vào số nguyên không âm `n` bằng lệnh `input`. Dùng vòng lặp `for` để tính giai thừa $P = n! = 1 \times 2 \times \dots \times n$ (quy ước $0! = 1$) và lưu kết quả vào biến `P`. Không sử dụng `factorial` hoặc `prod`.

## Kết quả mong đợi
Với `n = 0` thì `P = 1`; với `n = 5` thì `P = 120`; với `n = 8` thì `P = 40320`.

## Gợi ý 1
Khởi tạo `P = 1` trước vòng lặp để tự động đúng cả trường hợp `n = 0`.

## Gợi ý 2
Dùng `for k = 1:n` với `P = P * k;` (khi `n = 0`, dải `1:0` rỗng nên vòng lặp bỏ qua và giữ nguyên `P = 1`).

## Gợi ý 3
```matlab
n = input('Nhap so nguyen khong am n: ');
P = 1;
for k = 1:n
    P = P * ...;
end
```

## Lời giải
```matlab
n = input('Nhap so nguyen khong am n: ');
P = 1;
for k = 1:n
    P = P * k;
end
```

**Đáp án mẫu:** `n = 0 → P = 1`, `n = 1 → P = 1`, `n = 5 → P = 120`, `n = 8 → P = 40320`.

- Khởi tạo `P = 1` giúp bao trọn trường hợp biên $0! = 1$.
- Vòng `for k = 1:n` nhân dồn từ `1` đến `n`.

**Lỗi hay gặp:** khởi tạo `P = 0` hoặc gọi `factorial(n)` trái yêu cầu.
