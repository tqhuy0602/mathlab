---
slug: bt5-dt-tam-giac-vuong
number: 60
title: "Hàm kiểm tra và tính diện tích tam giác vuông"
topic: func
level: 2
source: "BT_5.pdf · Bài 1"
tags: [function, if, sort]
starter: |
  S = DT_TamGiac_Vuong(3, 4, 5)
functionFiles:
  DT_TamGiac_Vuong.m: |
    function S = DT_TamGiac_Vuong(a, b, c)
    % Trả về diện tích nếu là tam giác vuông, ngược lại trả về -1
    S = 0;
    end
---

## Đề bài
Viết hàm `S = DT_TamGiac_Vuong(a, b, c)` trong file `DT_TamGiac_Vuong.m` nhận độ dài 3 cạnh `a, b, c`:

- Nếu `a, b, c > 0` tạo thành **tam giác vuông** (thỏa định lý Pythagoras với sai số `1e-9`), trả về diện tích $S = \frac{1}{2} \times \text{cạnh góc vuông 1} \times \text{cạnh góc vuông 2}$.
- Ngược lại, in thông báo `khong phai tam giac vuong` và trả về `S = -1`.

## Kết quả mong đợi
`DT_TamGiac_Vuong(3, 4, 5) = 6`, `DT_TamGiac_Vuong(13, 5, 12) = 30`, `DT_TamGiac_Vuong(2, 3, 4) = -1`.

## Gợi ý 1
Sắp xếp 3 cạnh tăng dần `v = sort([a b c])` để `v(3)` luôn là cạnh lớn nhất (cạnh huyền ứng viên).

## Gợi ý 2
Kiểm tra `v(1) > 0 && abs(v(1)^2 + v(2)^2 - v(3)^2) < 1e-9`; nếu đúng thì `S = 0.5 * v(1) * v(2)`.

## Gợi ý 3
```matlab
function S = DT_TamGiac_Vuong(a, b, c)
v = sort([a b c]);
if v(1) > 0 && abs(v(1)^2 + v(2)^2 - v(3)^2) < 1e-9
    S = 0.5 * v(1) * v(2);
else
    disp('khong phai tam giac vuong');
    S = -1;
end
end
```

## Lời giải
```matlab
S = DT_TamGiac_Vuong(3, 4, 5)
```
```matlab
% file: DT_TamGiac_Vuong.m
function S = DT_TamGiac_Vuong(a, b, c)
v = sort([a b c]);
if v(1) > 0 && abs(v(1)^2 + v(2)^2 - v(3)^2) < 1e-9
    S = 0.5 * v(1) * v(2);
else
    disp('khong phai tam giac vuong');
    S = -1;
end
end
```

**Đáp án mẫu:** `(3, 4, 5) → 6`, `(13, 5, 12) → 30`, `(2, 3, 4) → -1`, `(0, 4, 4) → -1`.

- Sắp xếp 3 cạnh bằng `sort([a b c])` giúp không phải viết 3 trường hợp `a^2+b^2==c^2`, `a^2+c^2==b^2`, `b^2+c^2==a^2`.
