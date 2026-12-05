---
slug: ham-so-nguyen-to
number: 16
title: Hàm liệt kê các số nguyên tố không vượt quá n
topic: func
level: 3
source: "Đề 4 · 2023–2024"
tags: [function, for, if, mod, prime]
starter: |
  % Gọi thử hàm của bạn
  ds = liet_ke_nt(20)
functionFiles:
  liet_ke_nt.m: |
    function ds = liet_ke_nt(n)
    % Trả về vector hàng các số nguyên tố <= n
    ds = [];
    end
---

## Đề bài
Viết hàm `ds = liet_ke_nt(n)` trong file `liet_ke_nt.m` trả về vector hàng chứa tất cả các số nguyên tố $\le n$ theo thứ tự tăng dần. Nếu $n < 2$, hàm trả về vector rỗng `[]`.

Yêu cầu tự cài đặt kiểm tra bằng vòng lặp `for`, **không dùng** các hàm có sẵn `primes` hoặc `isprime`.

## Kết quả mong đợi
- `liet_ke_nt(1)` trả về `[]`.
- `liet_ke_nt(10)` trả về `[2 3 5 7]`.
- `liet_ke_nt(20)` trả về `[2 3 5 7 11 13 17 19]`.

## Gợi ý 1
Với mỗi số nguyên `k` từ `2` đến `n`, kiểm tra xem có ước `d` nào trong đoạn `2..floor(sqrt(k))` chia hết `k` hay không.

## Gợi ý 2
Dùng cờ logic `la_nt = true`, vòng lặp `for d = 2:floor(sqrt(k))`, `mod(k, d) == 0`, và ghép thêm vào cuối vector `ds = [ds, k];`.

## Gợi ý 3
```matlab
function ds = liet_ke_nt(n)
ds = [];
for k = 2:n
    la_nt = true;
    for d = 2:floor(sqrt(k))
        if mod(k, d) == 0
            la_nt = false;
            break;
        end
    end
    if la_nt
        ds = [ds, ...];
    end
end
end
```

## Lời giải
```matlab
ds = liet_ke_nt(20)
```
```matlab
% file: liet_ke_nt.m
function ds = liet_ke_nt(n)
ds = [];
for k = 2:n
    la_nt = true;
    for d = 2:floor(sqrt(k))
        if mod(k, d) == 0
            la_nt = false;
            break;
        end
    end
    if la_nt
        ds = [ds, k];
    end
end
end
```

**Đáp án mẫu:**
- `liet_ke_nt(1) = []`
- `liet_ke_nt(10) = [2 3 5 7]`
- `liet_ke_nt(20) = [2 3 5 7 11 13 17 19]`

- Vòng ngoài duyệt `k` từ `2` đến `n` (khi `n < 2`, vòng lặp không chạy và trả về `[]`).
- Vòng trong chỉ cần kiểm tra các ước từ `2` đến `floor(sqrt(k))`; gặp ước chia hết thì đặt `la_nt = false` và `break` ngay.

**Lỗi hay gặp:**
- Coi `1` là số nguyên tố (bắt đầu vòng lặp từ `1` thay vì `2`).
- Dùng `primes(n)` hoặc `isprime(k)` trái yêu cầu đề bài.
