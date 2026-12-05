---
slug: sheet-day-collatz
number: 133
title: "Hàm tính số bước của dãy Collatz (3n + 1)"
topic: func
level: 2
source: "Sheet · Chương 2 Bài 14 & 51"
tags: [function, while, if, mod, collatz]
starter: |
  len = collatz_len(10)
functionFiles:
  collatz_len.m: |
    function len = collatz_len(n)
    % Đếm số bước chuyển n về 1 theo quy tắc Collatz
    len = 0;
    end
---

## Đề bài
Viết hàm `len = collatz_len(n)` trong file `collatz_len.m` nhận số nguyên dương `n` và đếm số bước `len` cho tới khi `n == 1` theo quy tắc **Collatz**:

- Nếu `n` chẵn: thay `n = n / 2`.
- Nếu `n` lẻ: thay `n = 3 * n + 1`.

## Kết quả mong đợi
Với `n = 10`, dãy biến đổi là `5, 16, 8, 4, 2, 1` nên `collatz_len(10) = 6`; `collatz_len(15) = 17`; `collatz_len(1) = 0`.

## Gợi ý 1
Dùng vòng `while n > 1` kết hợp `if mod(n, 2) == 0`.

## Gợi ý 2
Tăng `len = len + 1;` sau mỗi lần biến đổi.

## Gợi ý 3
```matlab
function len = collatz_len(n)
len = 0;
while n > 1
    if mod(n, 2) == 0, n = n / 2; else, n = 3 * n + 1; end
    len = len + 1;
end
end
```

## Lời giải
```matlab
len = collatz_len(10)
```
```matlab
% file: collatz_len.m
function len = collatz_len(n)
len = 0;
while n > 1
    if mod(n, 2) == 0
        n = n / 2;
    else
        n = 3 * n + 1;
    end
    len = len + 1;
end
end
```

**Đáp án mẫu:** `1 → 0`, `10 → 6`, `15 → 17`, `27 → 111`.
