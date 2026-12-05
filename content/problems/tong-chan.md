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
Biến `S` chứa tổng $2 + 4 + \dots + 98 = 2450$.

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

**Đáp án:** `S = 2450` (gồm 49 số hạng chẵn từ 2 đến 98).

- Dòng 1: khởi tạo tổng `S` bằng `0` trước khi cộng dồn.
- Dòng 2: biến đếm `k` chạy qua các giá trị `2, 4, 6, …, 98` nhờ bước nhảy `2`.
- Dòng 3: cộng dồn từng giá trị `k` vào `S`.

**Lỗi hay gặp:**
- Nhầm cận trên thành `100` (`for k = 2:2:100`), cho ra `2550` thay vì `2450`.
- Dùng hàm `sum(2:2:98)` thay vì vòng lặp `for`, vi phạm yêu cầu đề bài.
