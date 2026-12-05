---
slug: tich-phan-va-nghiem-so
number: 5
title: Tích phân số và tìm nghiệm fzero
topic: basic
level: 3
source: "Đề 2 · 2023–2024"
tags: [integral, fzero, anonymous]
starter: |
  % Khai báo hàm ẩn danh và tính I, x0
  I = 0;
  x0 = 0;
---

## Đề bài
Sử dụng hàm ẩn danh `@(x)` và các công cụ giải tích số trong MATLAB để thực hiện hai yêu cầu sau:

1. Tính tích phân xác định sau bằng hàm `integral`, lưu kết quả vào biến `I`:
   $$I = \int_{0}^{1} \frac{1}{1 + x^2}\,dx$$
2. Tìm nghiệm thực `x0` của phương trình $\cos(x) - x = 0$ trong đoạn $[0, 1]$ bằng hàm `fzero`.

## Kết quả mong đợi
- `I ≈ 0.7854` (giá trị chính xác là $\frac{\pi}{4}$).
- `x0 ≈ 0.7391`.

## Gợi ý 1
Hàm truyền vào `integral` nên dùng toán tử từng phần tử (`./`, `.^`) để tương thích chuẩn MATLAB.

## Gợi ý 2
Dùng `integral(@(x) ..., 0, 1)` và `fzero(@(x) ..., [0 1])`.

## Gợi ý 3
```matlab
f = @(x) 1 ./ (1 + x.^2);
I = integral(f, 0, 1);
g = @(x) cos(x) - x;
x0 = fzero(g, ...);
```

## Lời giải
```matlab
f = @(x) 1 ./ (1 + x.^2);
I = integral(f, 0, 1);

g = @(x) cos(x) - x;
x0 = fzero(g, [0 1]);
```

**Đáp án:** `I = pi/4 ≈ 0.7853981634`, `x0 ≈ 0.7390851332`.

- Dòng 1–2: định nghĩa hàm ẩn danh `f(x)` với toán tử từng phần tử `./`, `.^` và tính tích phân trên `[0, 1]` bằng `integral`.
- Dòng 4–5: định nghĩa `g(x) = cos(x) - x` và truyền khoảng đổi dấu `[0 1]` vào `fzero` để tìm nghiệm thực.

**Lỗi hay gặp:**
- Dùng `/` hoặc `^` thay cho `./` và `.^` trong hàm truyền vào `integral`.
- Truyền khoảng `[a b]` mà `g(a)` và `g(b)` cùng dấu vào `fzero`.
