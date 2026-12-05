---
slug: bt3-dem-am-duong-khong
number: 55
title: "Đếm số phần tử âm, dương và bằng 0 trong vector"
topic: matrix
level: 1
source: "BT_3.pdf · TH Bài 5"
tags: [vector, logical, sum]
starter: |
  x = [4 0 5 -3 0 3 7 -1 6];
  dem_am = 0;
  dem_duong = 0;
  dem_khong = 0;
---

## Đề bài
Cho vector `x = [4 0 5 -3 0 3 7 -1 6];`. Đếm xem trong `x` có bao nhiêu phần tử **âm** (`dem_am`), bao nhiêu phần tử **dương** (`dem_duong`) và bao nhiêu phần tử **bằng 0** (`dem_khong`).

## Kết quả mong đợi
`dem_am = 2`, `dem_duong = 5`, `dem_khong = 2`.

## Gợi ý 1
Có thể dùng chỉ số logic `sum(x < 0)`, `sum(x > 0)`, `sum(x == 0)` hoặc duyệt vòng `for`.

## Gợi ý 2
Biểu thức `x < 0` trả về vector logic gồm `1` tại các phần tử âm và `0` ở các vị trí khác.

## Gợi ý 3
```matlab
x = [4 0 5 -3 0 3 7 -1 6];
dem_am = sum(x < 0);
dem_duong = sum(x > 0);
dem_khong = sum(x == 0);
```

## Lời giải
```matlab
x = [4 0 5 -3 0 3 7 -1 6];
dem_am = sum(x < 0);
dem_duong = sum(x > 0);
dem_khong = sum(x == 0);
```

**Đáp án:** `dem_am = 2` (-3, -1), `dem_duong = 5` (4, 5, 3, 7, 6), `dem_khong = 2` (hai số 0).

- Cách vector hóa bằng `sum(x < 0)` vừa ngắn gọn vừa đúng chuẩn MATLAB.
