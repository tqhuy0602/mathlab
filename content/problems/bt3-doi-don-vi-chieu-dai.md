---
slug: bt3-doi-don-vi-chieu-dai
number: 50
title: "Đổi đơn vị chiều dài từ mét bằng switch-case"
topic: basic
level: 2
source: "BT2_1.pdf · Bài 5"
tags: [switch, input, string]
starter: |
  L = input('Nhap chieu dai (m): ');
  unit = input('Nhap don vi (km, hm, dam, dm, cm, mm): ', 's');
  L1 = 0;
---

## Đề bài
Nhập chiều dài `L` (đơn vị mét) bằng `input` và chuỗi đơn vị đích `unit` bằng `input(..., 's')` thuộc một trong các giá trị `'km'`, `'hm'`, `'dam'`, `'dm'`, `'cm'`, `'mm'`.

Dùng `switch-case` tính giá trị quy đổi `L1` tương ứng (nếu đơn vị không hợp lệ thì gán `L1 = NaN`).

## Kết quả mong đợi
`L = 1, unit = 'cm' → L1 = 100`; `L = 250, unit = 'km' → L1 = 0.25`.

## Gợi ý 1
Các hệ số đổi từ mét: `km: /1000`, `hm: /100`, `dam: /10`, `dm: *10`, `cm: *100`, `mm: *1000`.

## Gợi ý 2
Dùng `switch lower(strtrim(unit))` hoặc `switch unit` so khớp trực tiếp với từng chuỗi.

## Gợi ý 3
```matlab
L = input('Nhap chieu dai (m): ');
unit = input('Nhap don vi: ', 's');
switch unit
    case 'km', L1 = L / 1000;
    case 'cm', L1 = L * 100;
    ...
    otherwise, L1 = NaN;
end
```

## Lời giải
```matlab
L = input('Nhap chieu dai (m): ');
unit = input('Nhap don vi (km, hm, dam, dm, cm, mm): ', 's');
switch unit
    case 'km'
        L1 = L / 1000;
    case 'hm'
        L1 = L / 100;
    case 'dam'
        L1 = L / 10;
    case 'dm'
        L1 = L * 10;
    case 'cm'
        L1 = L * 100;
    case 'mm'
        L1 = L * 1000;
    otherwise
        L1 = NaN;
end
```

**Đáp án mẫu:** `(1, 'cm') → 100`, `(250, 'km') → 0.25`, `(3.5, 'mm') → 3500`, `(12, 'dam') → 1.2`.

- Trong MATLAB, `switch` hỗ trợ so sánh trực tiếp chuỗi ký tự.
