---
slug: ucln
number: 14
title: Hàm Euclid tìm ƯCLN
topic: func
level: 2
source: "Đề 3 · 2021–2022"
tags: [function, while]
starter: |
  % Gọi thử hàm của bạn
  d = ucln(12, 18)
functionFiles:
  ucln.m: |
    function d = ucln(a, b)
    % Viết thuật toán Euclid ở đây
    d = 0;
    end
---

## Đề bài
Viết hàm `d = ucln(a, b)` trả về ước chung lớn nhất của hai số nguyên dương `a`, `b` bằng thuật toán Euclid (vòng `while`). Không dùng hàm `gcd`.

## Kết quả mong đợi
`ucln(12, 18)` trả về `6`.

## Gợi ý 1
ƯCLN(a, b) = ƯCLN(b, a mod b), dừng khi số dư bằng 0.

## Gợi ý 2
Dùng `while b ~= 0` và hàm `mod`.

## Gợi ý 3
```matlab
function d = ucln(a, b)
while b ~= 0
    r = mod(a, b);
    a = ...; b = ...;
end
d = a;
end
```

## Lời giải
```matlab
d = ucln(12, 18)
```
```matlab
% file: ucln.m
function d = ucln(a, b)
while b ~= 0
    r = mod(a, b);
    a = b;
    b = r;
end
d = a;
end
```

**Đáp án mẫu:** `ucln(12, 18) = 6`, `ucln(100, 75) = 25`, `ucln(7, 13) = 1`.

Mỗi vòng thay `(a, b)` bằng `(b, a mod b)`; khi `b = 0` thì `a` là ƯCLN.

**Lỗi hay gặp:**
- Cập nhật `a = b;` trước khi tính `mod(a, b)` hoặc ghi đè `b` trước khi gán `a = b`, khiến vòng lặp sai hoặc lặp vô hạn.
- Gọi trực tiếp hàm có sẵn `gcd(a, b)`, vi phạm ràng buộc đề bài.
