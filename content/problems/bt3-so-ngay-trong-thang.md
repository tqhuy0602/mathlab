---
slug: bt3-so-ngay-trong-thang
number: 47
title: "Tính số ngày trong tháng và kiểm tra năm nhuận"
topic: basic
level: 2
source: "BT2_1.pdf · Bài 2"
tags: [switch, if, mod, input]
starter: |
  m = input('Nhap thang (1-12): ');
  y = input('Nhap nam: ');
  ngay = 0;
---

## Đề bài
Nhập vào tháng `m` (1–12) và năm `y` bằng hai lệnh `input`. Dùng `switch-case` kết hợp điều kiện năm nhuận để tính số ngày của tháng đó và lưu vào biến `ngay`.

Biết năm nhuận là năm chia hết cho 400, **hoặc** chia hết cho 4 nhưng không chia hết cho 100. Nếu tháng không hợp lệ thì gán `ngay = 0`.

## Kết quả mong đợi
Tháng 2 năm 2024 → `ngay = 29`; tháng 2 năm 1900 → `ngay = 28`; tháng 4 năm 2025 → `ngay = 30`.

## Gợi ý 1
Trong MATLAB có thể gom nhiều nhánh bằng cell: `case {1, 3, 5, 7, 8, 10, 12}` và `case {4, 6, 9, 11}`.

## Gợi ý 2
Điều kiện năm nhuận: `mod(y, 400) == 0 || (mod(y, 4) == 0 && mod(y, 100) ~= 0)`.

## Gợi ý 3
```matlab
m = input('Nhap thang (1-12): ');
y = input('Nhap nam: ');
switch m
    case {1, 3, 5, 7, 8, 10, 12}
        ngay = 31;
    case {4, 6, 9, 11}
        ngay = 30;
    case 2
        ...
    otherwise
        ngay = 0;
end
```

## Lời giải
```matlab
m = input('Nhap thang (1-12): ');
y = input('Nhap nam: ');
switch m
    case {1, 3, 5, 7, 8, 10, 12}
        ngay = 31;
    case {4, 6, 9, 11}
        ngay = 30;
    case 2
        if mod(y, 400) == 0 || (mod(y, 4) == 0 && mod(y, 100) ~= 0)
            ngay = 29;
        else
            ngay = 28;
        end
    otherwise
        ngay = 0;
end
```

**Đáp án mẫu:** `(2, 2024) → 29`, `(2, 1900) → 28`, `(2, 2000) → 29`, `(4, 2025) → 30`, `(12, 2025) → 31`.

**Lỗi hay gặp:** chỉ kiểm tra `mod(y, 4) == 0` mà quên loại năm thế kỷ như `1900` (không nhuận) và giữ `2000` (nhuận).
