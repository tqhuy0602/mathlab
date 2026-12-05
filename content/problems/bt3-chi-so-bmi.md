---
slug: bt3-chi-so-bmi
number: 51
title: "Tính chỉ số BMI và phân loại thể trạng"
topic: basic
level: 1
source: "BT2_1.pdf · Bài 6"
tags: [if, input, string]
starter: |
  M = input('Nhap can nang (kg): ');
  h = input('Nhap chieu cao (m): ');
  BMI = 0;
  loai = '';
---

## Đề bài
Nhập cân nặng `M` (kg) và chiều cao `h` (m) bằng `input`. Tính chỉ số $BMI = \frac{M}{h^2}$ (lưu vào `BMI`) và phân loại vào biến chuỗi `loai`:

- `BMI < 18.5`: `'Duoi chuan'`
- `18.5 <= BMI < 25`: `'Chuan'`
- `25 <= BMI < 30`: `'Thua can'`
- `30 <= BMI <= 40`: `'Beo'`
- `BMI > 40`: `'Rat beo'`

## Kết quả mong đợi
`M = 65, h = 1.7 → BMI ≈ 22.4913, loai = 'Chuan'`.

## Gợi ý 1
Tính `BMI = M / h^2;` rồi phân nhánh theo thứ tự tăng dần bằng `if / elseif / else`.

## Gợi ý 2
Khi đã kiểm tra `BMI < 18.5` ở nhánh đầu, nhánh `elseif BMI < 25` tự động ứng với `18.5 <= BMI < 25`.

## Gợi ý 3
```matlab
M = input('Nhap can nang (kg): ');
h = input('Nhap chieu cao (m): ');
BMI = M / h^2;
if BMI < 18.5
    loai = 'Duoi chuan';
elseif BMI < 25
    loai = 'Chuan';
...
end
```

## Lời giải
```matlab
M = input('Nhap can nang (kg): ');
h = input('Nhap chieu cao (m): ');
BMI = M / h^2;
if BMI < 18.5
    loai = 'Duoi chuan';
elseif BMI < 25
    loai = 'Chuan';
elseif BMI < 30
    loai = 'Thua can';
elseif BMI <= 40
    loai = 'Beo';
else
    loai = 'Rat beo';
end
```

**Đáp án mẫu:** `(50, 1.75) → 'Duoi chuan'`, `(65, 1.7) → 'Chuan'`, `(80, 1.7) → 'Thua can'`, `(100, 1.7) → 'Beo'`, `(130, 1.7) → 'Rat beo'`.

**Lỗi hay gặp:** viết `18.5 <= BMI < 25` (trong MATLAB biểu thức này được hiểu là `(18.5 <= BMI) < 25`, luôn đúng!). Phải dùng `&&` hoặc chuỗi `elseif`.
