---
slug: bt5-giai-thua-to-hop
number: 64
title: "Hàm Giai_thua và hàm To_Hop gọi lồng nhau"
topic: func
level: 2
source: "BT_5.pdf · Bài 5–6"
tags: [function, for, giai-thua, to-hop]
starter: |
  C = To_Hop(8, 3)
functionFiles:
  Giai_thua.m: |
    function P = Giai_thua(n)
    P = 0;
    end
  To_Hop.m: |
    function C = To_Hop(n, k)
    C = 0;
    end
---

## Đề bài
Viết hai file hàm:

1. `Giai_thua.m`: `P = Giai_thua(n)` tính $n!$ bằng vòng lặp `for` (quy ước $0! = 1$).
2. `To_Hop.m`: `C = To_Hop(n, k)` tính tổ hợp $C_n^k = \frac{n!}{k!(n-k)!}$ bằng cách **gọi hàm `Giai_thua`**.

Không dùng `factorial` hay `nchoosek`.

## Kết quả mong đợi
`Giai_thua(5) = 120`, `To_Hop(8, 3) = 56`, `To_Hop(6, 0) = 1`.

## Gợi ý 1
Trong `Giai_thua.m`, khởi tạo `P = 1;` rồi lặp `for i = 1:n; P = P * i; end`.

## Gợi ý 2
Trong `To_Hop.m`, viết `C = Giai_thua(n) / (Giai_thua(k) * Giai_thua(n - k));`.

## Gợi ý 3
```matlab
% To_Hop.m
function C = To_Hop(n, k)
C = Giai_thua(n) / (Giai_thua(k) * Giai_thua(n - k));
end
```

## Lời giải
```matlab
C = To_Hop(8, 3)
```
```matlab
% file: Giai_thua.m
function P = Giai_thua(n)
P = 1;
for i = 1:n
    P = P * i;
end
end
```
```matlab
% file: To_Hop.m
function C = To_Hop(n, k)
C = Giai_thua(n) / (Giai_thua(k) * Giai_thua(n - k));
end
```

**Đáp án mẫu:** `Giai_thua(0) = 1`, `Giai_thua(6) = 720`, `To_Hop(8, 3) = 56`, `To_Hop(10, 4) = 210`.

- Chia nhỏ bài toán thành hai file hàm giúp tái sử dụng `Giai_thua` gọn gàng.
