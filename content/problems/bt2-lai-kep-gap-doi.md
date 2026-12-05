---
slug: bt2-lai-kep-gap-doi
number: 40
title: "Tính số năm lãi kép để lợi nhuận gấp đôi vốn ban đầu"
topic: loop
level: 2
source: "BT2.pdf · Bài 12"
tags: [while, input, lai-kep]
starter: |
  M = input('Nhap so tien von ban dau M: ');
  nam = 0;
---

## Đề bài
Giả sử ta đầu tư số tiền vốn ban đầu `M` (đọc bằng `input`) vào một quỹ tín dụng với lãi kép **10%/năm** (mỗi năm tổng tiền nhân thêm `1.1`).

Dùng vòng lặp `while` tính số năm nguyên dương nhỏ nhất `nam` để **lợi nhuận thu được** (tức `tong_tien - M`) đạt **ít nhất gấp đôi tiền vốn ban đầu** (`>= 2 * M`, tương đương tổng tiền `>= 3 * M`).

## Kết quả mong đợi
Với mọi `M > 0`, vì $1.1^{11} \approx 2.8531 < 3$ và $1.1^{12} \approx 3.1384 \ge 3$, kết quả là `nam = 12`.

## Gợi ý 1
Khởi tạo `tong = M; nam = 0;`, mỗi năm cập nhật `tong = tong * 1.1; nam = nam + 1;`.

## Gợi ý 2
Lặp khi lợi nhuận `tong - M < 2 * M` (tức `tong < 3 * M`).

## Gợi ý 3
```matlab
M = input('Nhap so tien von ban dau M: ');
tong = M;
nam = 0;
while tong - M < 2 * M
    tong = tong * 1.1;
    nam = nam + 1;
end
```

## Lời giải
```matlab
M = input('Nhap so tien von ban dau M: ');
tong = M;
nam = 0;
while tong - M < 2 * M
    tong = tong * 1.1;
    nam = nam + 1;
end
```

**Đáp án:** `nam = 12` (sau 12 năm, tổng tiền đạt $3.1384 M$, lợi nhuận $2.1384 M \ge 2M$).

- Số năm không phụ thuộc vào độ lớn của `M > 0` vì tỷ lệ tăng trưởng là nhân theo phần trăm.

**Lỗi hay gặp:** nhầm điều kiện "lợi nhuận gấp đôi vốn" (`tong >= 3*M`) với "tổng tiền gấp đôi vốn" (`tong >= 2*M`, cho ra 8 năm).
