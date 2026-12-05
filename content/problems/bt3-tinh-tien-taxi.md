---
slug: bt3-tinh-tien-taxi
number: 49
title: "Tính cước taxi bậc thang có giảm giá"
topic: basic
level: 2
source: "BT2_1.pdf · Bài 4"
tags: [if, input]
starter: |
  km = input('Nhap so km: ');
  tien = 0;
---

## Đề bài
Nhập quãng đường đi taxi `km` ($km > 0$) bằng `input`. Tính tổng số tiền `tien` (đồng) theo bảng giá lũy tiến:

- 1 km đầu tiên: `15000` đ/km.
- Từ km thứ 2 đến km thứ 5 (phần $1 < d \le 5$): `13500` đ/km.
- Từ km thứ 6 trở đi (phần $d > 5$): `11000` đ/km.
- Nếu tổng quãng đường **trên 120 km** (`km > 120`) thì giảm **10%** trên tổng tiền.

## Kết quả mong đợi
`km = 1 → 15000`, `km = 4 → 55500`, `km = 10 → 124000`, `km = 130 → 1299600`.

## Gợi ý 1
Chia 3 khoảng bằng `if / elseif / else`: `km <= 1`, `km <= 5`, và `km > 5`.

## Gợi ý 2
Sau khi tính xong giá lũy tiến, kiểm tra thêm `if km > 120; tien = tien * 0.9; end`.

## Gợi ý 3
```matlab
km = input('Nhap so km: ');
if km <= 1
    tien = km * 15000;
elseif km <= 5
    tien = 15000 + (km - 1) * 13500;
else
    tien = 15000 + 4 * 13500 + (km - 5) * 11000;
end
if km > 120
    tien = tien * 0.9;
end
```

## Lời giải
```matlab
km = input('Nhap so km: ');
if km <= 1
    tien = km * 15000;
elseif km <= 5
    tien = 15000 + (km - 1) * 13500;
else
    tien = 15000 + 4 * 13500 + (km - 5) * 11000;
end
if km > 120
    tien = tien * 0.9;
end
```

**Đáp án mẫu:** `km = 1 → 15000`, `km = 4 → 55500`, `km = 10 → 124000`, `km = 120 → 1334000`, `km = 130 → 1299600`.

**Lỗi hay gặp:** áp giá `11000` cho toàn bộ `km` thay vì tính lũy tiến từng bậc (1 km đầu + 4 km tiếp + phần còn lại).
