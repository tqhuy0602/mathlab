---
slug: ham-chuyen-nhiet-do
number: 13
title: Hàm chuyển đổi độ C sang độ F
topic: func
level: 1
source: "Slide chương 4"
tags: [function, nhiet-do]
starter: |
  % Gọi thử hàm của bạn
  f = c2f(37)
functionFiles:
  c2f.m: |
    function f = c2f(c)
    % Đổi nhiệt độ c (độ C) sang f (độ F)
    f = 0;
    end
---

## Đề bài
Viết hàm `f = c2f(c)` trong file `c2f.m` nhận vào nhiệt độ theo độ C (`c`, có thể là một số thực hoặc một vector) và trả về nhiệt độ tương ứng theo độ F theo công thức:

$$f = \frac{9}{5}c + 32$$

## Kết quả mong đợi
- `c2f(0)` trả về `32`.
- `c2f(100)` trả về `212`.
- `c2f(-40)` trả về `-40`.
- `c2f([0 20 37 100])` trả về `[32 68 98.6 212]`.

## Gợi ý 1
Trong MATLAB, phép nhân với hằng số `9/5` và phép cộng với hằng số `32` hoạt động trực tiếp trên cả số vô hướng lẫn vector.

## Gợi ý 2
Gán kết quả cho biến đầu ra `f` trong file `c2f.m`: `f = (9 / 5) * c + 32;`.

## Gợi ý 3
```matlab
function f = c2f(c)
f = (9 / 5) * c + ...;
end
```

## Lời giải
```matlab
f = c2f(37)
```
```matlab
% file: c2f.m
function f = c2f(c)
f = (9 / 5) * c + 32;
end
```

**Đáp án mẫu:** `c2f(0) = 32`, `c2f(37) = 98.6`, `c2f(100) = 212`, `c2f(-40) = -40`.

- Biểu thức `(9 / 5) * c + 32` tự động áp dụng cho từng phần tử khi `c` là vector hay ma trận.

**Lỗi hay gặp:**
- Viết ngược công thức thành `(5 / 9) * (c - 32)` (đó là công thức đổi từ độ F sang độ C).
- Đặt tên biến trả về khác với tên khai báo `f` ở dòng `function f = c2f(c)`.
