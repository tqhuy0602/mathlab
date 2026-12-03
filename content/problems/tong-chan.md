---
slug: tong-chan
number: 1
title: Tổng các số chẵn
topic: loop
level: 1
source: "Đề 1 · 2020–2021"
tags: [for, tong]
starter: |
  S = 0;
---

## Đề bài
Viết chương trình tính $S = 2 + 4 + \dots + 98$ bằng vòng lặp `for`. Lưu kết quả vào biến `S`.

## Kết quả mong đợi
Biến `S` chứa tổng cần tính.

## Gợi ý 1
Các số chẵn từ 2 đến 98 cách nhau 2 đơn vị: dùng bước nhảy trong vòng lặp.

## Gợi ý 2
Dùng `for k = a:b:c` với bước `b = 2`.

## Gợi ý 3
```matlab
S = 0;
for k = 2:2:98
    S = S + ...;
end
```

## Lời giải
```matlab
S = 0;
for k = 2:2:98
    S = S + k;
end
```
- Dòng 1: khởi tạo tổng bằng 0.
- Dòng 2: `k` chạy qua 2, 4, …, 98.
- Dòng 3: cộng dồn `k` vào `S`.
