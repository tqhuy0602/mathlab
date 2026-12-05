---
slug: nhap-tinh-hinh-tron
number: 4
title: Nhập bán kính và tính hình tròn
topic: basic
level: 2
source: "Đề 1 · 2021–2022"
tags: [input, pi]
starter: |
  r = input('Nhap ban kinh r: ');
  % Tính chu vi C và diện tích S
  C = 0;
  S = 0;
---

## Đề bài
Viết chương trình dùng hàm `input` đọc bán kính `r` của hình tròn từ người dùng, sau đó tính:

- Chu vi $C = 2\pi r$ lưu vào biến `C`.
- Diện tích $S = \pi r^2$ lưu vào biến `S`.

Hệ thống sẽ chạy chương trình với nhiều giá trị bán kính `r` khác nhau để kiểm tra.

## Kết quả mong đợi
Ví dụ khi nhập `r = 5`, ta có `C ≈ 31.4159` và `S ≈ 78.5398`.

## Gợi ý 1
Đọc bán kính bằng `r = input(...)` rồi áp dụng trực tiếp công thức chu vi và diện tích với hằng số `pi`.

## Gợi ý 2
Dùng `input`, `pi`, phép nhân `*` và lũy thừa `^2`.

## Gợi ý 3
```matlab
r = input('Nhap ban kinh r: ');
C = 2 * pi * r;
S = ...;
```

## Lời giải
```matlab
r = input('Nhap ban kinh r: ');
C = 2 * pi * r;
S = pi * r^2;
```

**Đáp án mẫu:**
- Với `r = 1`: `C ≈ 6.2832`, `S ≈ 3.1416`.
- Với `r = 5`: `C ≈ 31.4159`, `S ≈ 78.5398`.

- Dòng 1: đọc giá trị số `r` từ luồng dữ liệu nhập.
- Dòng 2–3: tính chu vi `C` và diện tích `S` dựa trên hằng số `pi` có sẵn trong MATLAB.

**Lỗi hay gặp:**
- Gán cứng `r = 5` thay vì dùng `input`, làm trượt các bộ dữ liệu kiểm thử ẩn.
- Dùng `3.14` thay vì `pi`, gây sai số vượt ngưỡng `1e-9`.
