---
slug: bt13-tao-vector-a-b
number: 116
title: "Hàm Taovector(a, b) tự động tăng hoặc giảm"
topic: func
level: 1
source: "BT_13.pdf · Bài 4"
tags: [function, if, colon]
starter: |
  V = Taovector(5, 1)
functionFiles:
  Taovector.m: |
    function V = Taovector(a, b)
    % Trả vector tăng dần nếu a < b, giảm dần nếu a > b, hoặc [a] nếu a == b
    V = [];
    end
---

## Đề bài
Viết hàm `V = Taovector(a, b)` trong file `Taovector.m` nhận hai số nguyên bất kỳ `a, b`:

- Nếu $a < b$: trả về vector hàng tăng liên tiếp từ `a` đến `b` (`a:b`).
- Nếu $a > b$: trả về vector hàng giảm liên tiếp từ `a` xuống `b` (`a:-1:b`).
- Nếu $a = b$: trả về mảng `1×1` chứa `a`.

## Kết quả mong đợi
`Taovector(2, 5) = [2 3 4 5]`; `Taovector(5, 1) = [5 4 3 2 1]`; `Taovector(3, 3) = 3`.

## Gợi ý 1
Chỉ cần phân nhánh `if a <= b; V = a:b; else; V = a:-1:b; end`.

## Gợi ý 2
Khi `a == b`, biểu thức `a:b` tự động trả về `a`.

## Gợi ý 3
```matlab
function V = Taovector(a, b)
if a <= b
    V = a:b;
else
    V = a:-1:b;
end
end
```

## Lời giải
```matlab
V = Taovector(5, 1)
```
```matlab
% file: Taovector.m
function V = Taovector(a, b)
if a <= b
    V = a:b;
else
    V = a:-1:b;
end
end
```

**Đáp án mẫu:** `(2, 5) → [2 3 4 5]`, `(5, 1) → [5 4 3 2 1]`, `(-2, 2) → [-2 -1 0 1 2]`, `(3, 3) → 3`.
