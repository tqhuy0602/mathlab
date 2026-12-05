---
slug: ham-thong-ke-vector
number: 15
title: Hàm nhiều đầu ra thống kê vector
topic: func
level: 2
source: "Đề 2 · 2022–2023"
tags: [function, nargout, min, max, mean]
starter: |
  % Gọi thử hàm với một vector mẫu
  [nho, lon, tb] = thongke([4 1 9 2])
functionFiles:
  thongke.m: |
    function [nho, lon, tb] = thongke(v)
    % Trả về giá trị nhỏ nhất, lớn nhất và trung bình của vector v
    nho = 0;
    lon = 0;
    tb = 0;
    end
---

## Đề bài
Viết hàm nhiều đầu ra `[nho, lon, tb] = thongke(v)` trong file `thongke.m` nhận vào một vector số thực không rỗng `v` và trả về lần lượt 3 đại lượng thống kê:

1. `nho`: giá trị nhỏ nhất của `v`.
2. `lon`: giá trị lớn nhất của `v`.
3. `tb`: giá trị trung bình cộng của `v`.

## Kết quả mong đợi
Với `v = [4 1 9 2]`, lệnh `[nho, lon, tb] = thongke(v)` trả về `nho = 1`, `lon = 9`, `tb = 4`.

## Gợi ý 1
Hàm MATLAB có thể trả về nhiều biến bằng cú pháp `function [out1, out2, out3] = ten_ham(in)`.

## Gợi ý 2
Dùng các hàm có sẵn `min(v)`, `max(v)`, `mean(v)` (hoặc `sum(v) / length(v)`).

## Gợi ý 3
```matlab
function [nho, lon, tb] = thongke(v)
nho = min(v);
lon = max(v);
tb = ...;
end
```

## Lời giải
```matlab
[nho, lon, tb] = thongke([4 1 9 2])
```
```matlab
% file: thongke.m
function [nho, lon, tb] = thongke(v)
nho = min(v);
lon = max(v);
tb = mean(v);
end
```

**Đáp án mẫu:**
- `thongke([4 1 9 2])` → `nho = 1`, `lon = 9`, `tb = 4`.
- `thongke([-5 0 5 10])` → `nho = -5`, `lon = 10`, `tb = 2.5`.

- Cả ba biến đầu ra `nho`, `lon`, `tb` đều được gán rõ ràng trước khi kết thúc hàm.

**Lỗi hay gặp:**
- Đảo thứ tự đầu ra (ví dụ `[lon, nho, tb]` thay vì `[nho, lon, tb]`).
- Quên dấu ngoặc vuông `[...]` khi khai báo nhiều biến trả về.
