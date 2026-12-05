---
slug: bt3-bang-cuu-chuong-switch
number: 48
title: "Lập bảng cửu chương 2 đến 9 với switch-case"
topic: loop
level: 1
source: "BT2_1.pdf · Bài 3"
tags: [switch, for, input]
starter: |
  k = input('Nhap bang cuu chuong (2-9): ');
  bang = [];
---

## Đề bài
Nhập số nguyên `k` bằng `input`. Dùng cấu trúc `switch-case-otherwise` lập vector hàng `bang` kích thước `1×10` chứa kết quả bảng cửu chương của `k` ($k \times 1, k \times 2, \dots, k \times 10$) khi $k \in \{2, 3, \dots, 9\}$; ngược lại gán `bang = []`.

## Kết quả mong đợi
Với `k = 3` thì `bang = [3 6 9 12 15 18 21 24 27 30]`; với `k = 1` thì `bang = []`.

## Gợi ý 1
Dùng `case {2, 3, 4, 5, 6, 7, 8, 9}` (hoặc liệt kê từng `case`) rồi tính `k * (1:10)`.

## Gợi ý 2
Nhánh `otherwise` gán `bang = [];`.

## Gợi ý 3
```matlab
k = input('Nhap bang cuu chuong (2-9): ');
switch k
    case {2, 3, 4, 5, 6, 7, 8, 9}
        bang = k * (1:10);
    otherwise
        bang = [];
end
```

## Lời giải
```matlab
k = input('Nhap bang cuu chuong (2-9): ');
switch k
    case {2, 3, 4, 5, 6, 7, 8, 9}
        bang = k * (1:10);
    otherwise
        bang = [];
end
```

**Đáp án mẫu:** `k = 2 → [2 4 ... 20]`, `k = 7 → [7 14 ... 70]`, `k = 10 → []`.

- Dùng cell list `{2, 3, ..., 9}` trong `switch-case` giúp mã gọn và dễ bảo trì.
