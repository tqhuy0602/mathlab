---
slug: ck20-ham-hinh-hoc
number: 125
title: "Đề 1, 3, 4 (2020–2021): Bộ hàm hình học tròn, trụ, chữ nhật"
topic: func
level: 1
source: "Cuối kỳ Đề 1, 3, 4 · 2020–2021"
tags: [function, if, pi]
starter: |
  S_tron = Dientich(3)
  V_tru = Thetich(3, 5)
  P_hcn = Hinhchunhat(4, 6, 1)
functionFiles:
  Dientich.m: |
    function KQ = Dientich(r)
    KQ = 0;
    end
  Thetich.m: |
    function KQ = Thetich(r, h)
    KQ = 0;
    end
  Hinhchunhat.m: |
    function S = Hinhchunhat(a, b, n)
    S = 0;
    end
---

## Đề bài
Viết 3 file hàm xuất hiện trong Bài 2 các đề thi cuối kỳ 2020–2021:

1. `Dientich.m`: `KQ = Dientich(r)` tính diện tích hình tròn $\pi r^2$.
2. `Thetich.m`: `KQ = Thetich(r, h)` tính thể tích hình trụ $\pi r^2 h$.
3. `Hinhchunhat.m`: `S = Hinhchunhat(a, b, n)` trả về **chu vi** $2(a + b)$ nếu `n == 1`, và **diện tích** $a \cdot b$ nếu `n == 2`.

## Kết quả mong đợi
`Dientich(3) = 9*pi`, `Thetich(3, 5) = 45*pi`, `Hinhchunhat(4, 6, 1) = 20`, `Hinhchunhat(4, 6, 2) = 24`.

## Gợi ý 1
Dùng hằng số `pi` có sẵn trong MATLAB.

## Gợi ý 2
Trong `Hinhchunhat.m`, dùng `if n == 1 ... elseif n == 2 ... end`.

## Gợi ý 3
```matlab
% Hinhchunhat.m
function S = Hinhchunhat(a, b, n)
if n == 1, S = 2 * (a + b);
elseif n == 2, S = a * b;
else, S = NaN; end
end
```

## Lời giải
```matlab
S_tron = Dientich(3)
V_tru = Thetich(3, 5)
P_hcn = Hinhchunhat(4, 6, 1)
```
```matlab
% file: Dientich.m
function KQ = Dientich(r)
KQ = pi * r.^2;
end
```
```matlab
% file: Thetich.m
function KQ = Thetich(r, h)
KQ = pi * r.^2 .* h;
end
```
```matlab
% file: Hinhchunhat.m
function S = Hinhchunhat(a, b, n)
if n == 1
    S = 2 * (a + b);
elseif n == 2
    S = a * b;
else
    S = NaN;
end
end
```

**Đáp án mẫu:** ba hàm hình học cơ bản giúp ôn nhanh cấu trúc file hàm và rẽ nhánh `if-elseif`.
