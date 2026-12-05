---
slug: bt2-to-hop-mot-for
number: 38
title: "Hàm tính tổ hợp C(n, k) chỉ dùng một vòng for"
topic: func
level: 2
source: "BT2.pdf · Bài 10"
tags: [function, for, to-hop]
starter: |
  % Gọi thử hàm của bạn
  C = tohop_for(10, 3)
functionFiles:
  tohop_for.m: |
    function C = tohop_for(n, k)
    % Tính tổ hợp C(n, k) bằng một vòng for
    C = 0;
    end
---

## Đề bài
Viết hàm `C = tohop_for(n, k)` trong file `tohop_for.m` tính tổ hợp chập $k$ của $n$ ($0 \le k \le n$):

$$C_n^k = \frac{n!}{k!(n - k)!}$$

Yêu cầu chỉ dùng vòng lặp `for`, **không dùng** `nchoosek`, `factorial` hay `prod`.

## Kết quả mong đợi
`tohop_for(5, 2) = 10`, `tohop_for(10, 3) = 120`, `tohop_for(7, 0) = 1`.

## Gợi ý 1
Dùng công thức rút gọn $C_n^k = \prod_{i=1}^{k} \frac{n - k + i}{i}$ hoặc tính đồng thời `n!`, `k!`, `(n-k)!` trong một vòng `for i = 1:n`.

## Gợi ý 2
Tính từng bước `C = C * (n - k + i) / i` tránh tràn số tốt hơn khi `n` lớn.

## Gợi ý 3
```matlab
function C = tohop_for(n, k)
C = 1;
for i = 1:k
    C = C * (n - k + i) / i;
end
end
```

## Lời giải
```matlab
C = tohop_for(10, 3)
```
```matlab
% file: tohop_for.m
function C = tohop_for(n, k)
C = 1;
for i = 1:k
    C = C * (n - k + i) / i;
end
end
```

**Đáp án mẫu:** `tohop_for(5, 2) = 10`, `tohop_for(10, 3) = 120`, `tohop_for(7, 0) = 1`, `tohop_for(8, 8) = 1`.

- Nhờ tích $\prod_{i=1}^k \frac{n-k+i}{i}$, chỉ cần một vòng `for` chạy `k` bước và không bị tràn số như khi nhân đủ `n!`.
