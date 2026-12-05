---
slug: bt2-kiem-tra-nguyen-to
number: 37
title: "Kiểm tra số nguyên tố bằng vòng lặp"
topic: loop
level: 2
source: "BT2.pdf · Bài 9"
tags: [for, if, mod, input, prime]
starter: |
  n = input('Nhap so nguyen duong n: ');
  la_nt = false;
---

## Đề bài
Nhập vào một số nguyên dương `n` bằng `input`. Dùng vòng lặp để kiểm tra `n` có phải là **số nguyên tố** hay không và lưu kết quả logic (`true` hoặc `false`) vào biến `la_nt`. Không dùng hàm `isprime` hoặc `primes`.

## Kết quả mong đợi
`n = 1 → false`, `n = 2 → true`, `n = 17 → true`, `n = 21 → false`.

## Gợi ý 1
Các số `n < 2` không phải số nguyên tố. Với `n >= 2`, kiểm tra ước từ `2` đến `floor(sqrt(n))`.

## Gợi ý 2
Nếu tồn tại `d` sao cho `mod(n, d) == 0`, đặt `la_nt = false;` và dùng `break` thoát vòng lặp.

## Gợi ý 3
```matlab
n = input('Nhap so nguyen duong n: ');
if n < 2
    la_nt = false;
else
    la_nt = true;
    for d = 2:floor(sqrt(n))
        if mod(n, d) == 0
            la_nt = false;
            break;
        end
    end
end
```

## Lời giải
```matlab
n = input('Nhap so nguyen duong n: ');
if n < 2
    la_nt = false;
else
    la_nt = true;
    for d = 2:floor(sqrt(n))
        if mod(n, d) == 0
            la_nt = false;
            break;
        end
    end
end
```

**Đáp án mẫu:** `1 → false`, `2 → true`, `17 → true`, `21 → false`, `97 → true`.

- Chỉ cần duyệt ước đến $\lfloor\sqrt{n}\rfloor$; với `n = 2` hoặc `3`, dải `2:1` rỗng nên giữ nguyên `la_nt = true`.

**Lỗi hay gặp:** quên loại trừ `n = 1` hoặc dùng `isprime(n)`.
