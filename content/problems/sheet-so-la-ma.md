---
slug: sheet-so-la-ma
number: 137
title: "Hàm chuyển đổi số La Mã sang hệ thập phân"
topic: func
level: 3
premium: true
source: "Sheet · Chương 2 Bài 52"
tags: [function, for, switch, string]
starter: |
  n = roman2dec('MCMXCIV')
functionFiles:
  roman2dec.m: |
    function n = roman2dec(str)
    % Chuyển chuỗi số La Mã hợp lệ (I, V, X, L, C, D, M) sang số thập phân
    n = 0;
    end
---

## Đề bài
Viết hàm `n = roman2dec(str)` trong file `roman2dec.m` chuyển chuỗi số La Mã (chữ hoa, gồm `I=1, V=5, X=10, L=50, C=100, D=500, M=1000`, hỗ trợ đầy đủ quy tắc trừ như `IV=4, IX=9, XL=40, XC=90, CD=400, CM=900`) sang giá trị thập phân.

## Kết quả mong đợi
`roman2dec('IX') = 9`, `roman2dec('XLII') = 42`, `roman2dec('MCMXCIV') = 1994`, `roman2dec('MMXXVI') = 2026`.

## Gợi ý 1
Đổi từng ký tự `str(i)` sang giá trị số `val(i)` bằng `switch str(i)`.

## Gợi ý 2
Duyệt `i = 1:length(val)`: nếu `i < length(val)` và `val(i) < val(i + 1)` thì **trừ** `val(i)`, ngược lại **cộng** `val(i)`.

## Gợi ý 3
```matlab
function n = roman2dec(str)
L = length(str); vals = zeros(1, L);
for i = 1:L
    switch str(i)
        case 'I', vals(i) = 1; case 'V', vals(i) = 5;
        case 'X', vals(i) = 10; case 'L', vals(i) = 50;
        case 'C', vals(i) = 100; case 'D', vals(i) = 500;
        case 'M', vals(i) = 1000;
    end
end
n = 0;
for i = 1:L
    if i < L && vals(i) < vals(i + 1), n = n - vals(i); else, n = n + vals(i); end
end
end
```

## Lời giải
```matlab
n = roman2dec('MCMXCIV')
```
```matlab
% file: roman2dec.m
function n = roman2dec(str)
L = length(str);
vals = zeros(1, L);
for i = 1:L
    switch str(i)
        case 'I', vals(i) = 1;
        case 'V', vals(i) = 5;
        case 'X', vals(i) = 10;
        case 'L', vals(i) = 50;
        case 'C', vals(i) = 100;
        case 'D', vals(i) = 500;
        case 'M', vals(i) = 1000;
    end
end
n = 0;
for i = 1:L
    if i < L && vals(i) < vals(i + 1)
        n = n - vals(i);
    else
        n = n + vals(i);
    end
end
end
```

**Đáp án mẫu:** quy tắc "nhỏ đứng trước lớn thì trừ" xử lý gọn cả 6 cặp `IV, IX, XL, XC, CD, CM` trong một lần duyệt.
