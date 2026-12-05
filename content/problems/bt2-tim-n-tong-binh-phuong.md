---
slug: bt2-tim-n-tong-binh-phuong
number: 34
title: "Tìm n lớn nhất sao cho tổng bình phương nhỏ hơn 200"
topic: loop
level: 2
source: "BT2.pdf · Bài 6"
tags: [while, tong]
starter: |
  % Tìm n nguyên dương lớn nhất để 1^2 + 2^2 + ... + n^2 < 200
  n = 0;
  S = 0;
---

## Đề bài
Dùng vòng lặp `while` tìm số nguyên dương `n` **lớn nhất** thỏa mãn:

$$S = \sum_{k=1}^{n} k^2 < 200$$

Lưu kết quả vào hai biến `n` và `S` (tổng tương ứng với `n` tìm được).

## Kết quả mong đợi
`n = 7` và `S = 140` (vì với $n = 8$, tổng bằng $140 + 64 = 204 \ge 200$).

## Gợi ý 1
Trước khi cộng `(n + 1)^2`, kiểm tra xem `S + (n + 1)^2 < 200` còn đúng hay không.

## Gợi ý 2
Dùng vòng `while S + (n + 1)^2 < 200` để tự động dừng đúng tại `n` lớn nhất.

## Gợi ý 3
```matlab
n = 0;
S = 0;
while S + (n + 1)^2 < 200
    n = n + 1;
    S = S + n^2;
end
```

## Lời giải
```matlab
n = 0;
S = 0;
while S + (n + 1)^2 < 200
    n = n + 1;
    S = S + n^2;
end
```

**Đáp án:** `n = 7`, `S = 140`.

- Kiểm tra điều kiện `S + (n + 1)^2 < 200` ngay ở đầu vòng `while` giúp không bị cộng lố số hạng `8^2 = 64`.

**Lỗi hay gặp:** viết `while S < 200` rồi quên trừ lại bước cuối, khiến `n = 8` và `S = 204`.
