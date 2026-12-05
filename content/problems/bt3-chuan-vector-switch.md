---
slug: bt3-chuan-vector-switch
number: 52
title: "Tính chuẩn 1, chuẩn 2 và chuẩn vô cùng của vector"
topic: matrix
level: 2
source: "BT_3.pdf · Bài 7"
tags: [switch, input, vector, norm]
starter: |
  x = input('Nhap vector x: ');
  p = input('Nhap loai chuan (1, 2, hoac Inf): ');
  chuan = 0;
---

## Đề bài
Nhập vào vector `x` và loại chuẩn `p` (`1`, `2` hoặc `Inf`) bằng `input`. Dùng `switch-case` tính chuẩn tương ứng lưu vào biến `chuan` mà **không dùng** hàm `norm`:

- `p = 1`: $\|x\|_1 = \sum |x_i|$
- `p = 2`: $\|x\|_2 = \sqrt{\sum x_i^2}$
- `p = Inf`: $\|x\|_\infty = \max |x_i|$

## Kết quả mong đợi
Với `x = [3 -4 0]`: `p = 1 → 7`, `p = 2 → 5`, `p = Inf → 4`.

## Gợi ý 1
Dùng `sum(abs(x))`, `sqrt(sum(x.^2))` và `max(abs(x))`.

## Gợi ý 2
Đặt 3 nhánh `case 1`, `case 2`, `case Inf` trong khối `switch p`.

## Gợi ý 3
```matlab
x = input('Nhap vector x: ');
p = input('Nhap loai chuan (1, 2, hoac Inf): ');
switch p
    case 1, chuan = sum(abs(x));
    case 2, chuan = sqrt(sum(x.^2));
    case Inf, chuan = max(abs(x));
end
```

## Lời giải
```matlab
x = input('Nhap vector x: ');
p = input('Nhap loai chuan (1, 2, hoac Inf): ');
switch p
    case 1
        chuan = sum(abs(x));
    case 2
        chuan = sqrt(sum(x.^2));
    case Inf
        chuan = max(abs(x));
    otherwise
        chuan = NaN;
end
```

**Đáp án mẫu:** với `x = [3 -4 0]`, chuẩn 1 bằng `7`, chuẩn 2 bằng `5`, chuẩn vô cùng bằng `4`.

**Lỗi hay gặp:** viết `x^2` thay vì `x.^2` khi tính chuẩn 2 của vector.
