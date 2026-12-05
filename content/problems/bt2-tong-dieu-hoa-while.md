---
slug: bt2-tong-dieu-hoa-while
number: 33
title: "Tính tổng điều hòa bằng vòng while"
topic: loop
level: 1
source: "BT2.pdf · Bài 5"
tags: [while, input, tong]
starter: |
  n = input('Nhap so nguyen duong n: ');
  S = 0;
---

## Đề bài
Nhập vào một số nguyên dương `n` bằng `input`. Dùng vòng lặp `while` tính tổng điều hòa và lưu vào biến `S`:

$$S = \sum_{k=1}^{n} \frac{1}{k} = 1 + \frac{1}{2} + \dots + \frac{1}{n}$$

## Kết quả mong đợi
Với `n = 1` thì `S = 1`; với `n = 4` thì `S = 2.0833`; với `n = 10` thì `S ≈ 2.9290`.

## Gợi ý 1
Khởi tạo biến đếm `k = 1` và tổng `S = 0`, lặp khi `k <= n`.

## Gợi ý 2
Trong thân `while`, cộng `1 / k` vào `S` rồi nhớ tăng `k = k + 1;` để tránh lặp vô hạn.

## Gợi ý 3
```matlab
n = input('Nhap so nguyen duong n: ');
S = 0;
k = 1;
while k <= n
    S = S + 1 / k;
    k = k + 1;
end
```

## Lời giải
```matlab
n = input('Nhap so nguyen duong n: ');
S = 0;
k = 1;
while k <= n
    S = S + 1 / k;
    k = k + 1;
end
```

**Đáp án mẫu:** `n = 1 → S = 1`, `n = 4 → S = 25/12 ≈ 2.083333`, `n = 10 → S ≈ 2.928968`.

- Biến `k` tăng dần từ `1` đến `n` trong vòng `while`.

**Lỗi hay gặp:** quên dòng `k = k + 1;` gây lỗi quá thời gian (vòng lặp vô hạn).
