---
slug: bt2-rand-vuot-nguong
number: 36
title: "Đếm số bước rand(1) vượt ngưỡng 0.95"
topic: loop
level: 2
source: "BT2.pdf · Bài 8"
tags: [while, rand]
starter: |
  r = 0;
  buoc = 0;
  % Dùng while và rand(1) cho đến khi r > 0.95
---

## Đề bài
Khởi tạo `r = 0; buoc = 0;`. Dùng vòng lặp `while r <= 0.95`, ở mỗi bước sinh một số ngẫu nhiên bằng `r = rand(1);` và tăng biến đếm `buoc = buoc + 1;` cho đến khi `r > 0.95`.

## Kết quả mong đợi
Biến `buoc` lưu số lần gọi `rand(1)` cho tới khi thu được giá trị `r > 0.95` (hệ thống dùng seed cố định khi chấm nên kết quả hoàn toàn xác định).

## Gợi ý 1
Khởi tạo `r = 0` (nhỏ hơn hoặc bằng `0.95`) để vòng lặp `while` luôn chạy ít nhất một lần.

## Gợi ý 2
Trong vòng lặp, gọi đúng một lần `r = rand(1);` và tăng `buoc = buoc + 1;`.

## Gợi ý 3
```matlab
r = 0;
buoc = 0;
while r <= 0.95
    r = rand(1);
    buoc = buoc + 1;
end
```

## Lời giải
```matlab
r = 0;
buoc = 0;
while r <= 0.95
    r = rand(1);
    buoc = buoc + 1;
end
```

**Đáp án:** `buoc` là số lần sinh `rand(1)` cần thiết (với seed chuẩn của bộ chấm, `r` cuối cùng luôn `> 0.95`).

- Mỗi vòng chỉ gọi `rand(1)` đúng một lần để giữ nguyên chuỗi ngẫu nhiên theo seed.

**Lỗi hay gặp:** gọi `rand(1)` lần đầu trước vòng `while` mà quên khởi tạo `buoc = 1`.
