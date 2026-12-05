---
slug: bt3-tong-theo-loai-vector
number: 53
title: "Tính tổng số chẵn, lẻ, nguyên tố lẻ và chính phương trong vector"
topic: loop
level: 2
source: "BT_3.pdf · TH Bài 2"
tags: [for, if, mod, isprime, sqrt]
starter: |
  v = [1 2 3 4 5 6 7 8 9 11 16 25 27 29];
  S_chan = 0;
  S_le = 0;
  S_nt_le = 0;
  S_cp = 0;
---

## Đề bài
Cho vector số nguyên dương `v = [1 2 3 4 5 6 7 8 9 11 16 25 27 29];`. Tính 4 tổng sau và lưu đúng tên biến:

1. `S_chan`: tổng các số chẵn trong `v`.
2. `S_le`: tổng các số lẻ trong `v`.
3. `S_nt_le`: tổng các số **nguyên tố lẻ** trong `v`.
4. `S_cp`: tổng các **số chính phương** trong `v` ($k$ là số chính phương nếu $\sqrt{k}$ là số nguyên).

## Kết quả mong đợi
`S_chan = 36`, `S_le = 117`, `S_nt_le = 55`, `S_cp = 55`.

## Gợi ý 1
Dùng `mod(x, 2) == 0` cho số chẵn, `isprime(x)` kiểm tra số nguyên tố, và `floor(sqrt(x))^2 == x` kiểm tra số chính phương.

## Gợi ý 2
Duyệt từng phần tử `x = v(i)` trong vòng lặp `for` và cộng vào các tổng tương ứng.

## Gợi ý 3
```matlab
v = [1 2 3 4 5 6 7 8 9 11 16 25 27 29];
S_chan = 0; S_le = 0; S_nt_le = 0; S_cp = 0;
for i = 1:length(v)
    x = v(i);
    if mod(x, 2) == 0, S_chan = S_chan + x; else, S_le = S_le + x; end
    if isprime(x) && mod(x, 2) == 1, S_nt_le = S_nt_le + x; end
    if round(sqrt(x))^2 == x, S_cp = S_cp + x; end
end
```

## Lời giải
```matlab
v = [1 2 3 4 5 6 7 8 9 11 16 25 27 29];
S_chan = 0;
S_le = 0;
S_nt_le = 0;
S_cp = 0;
for i = 1:length(v)
    x = v(i);
    if mod(x, 2) == 0
        S_chan = S_chan + x;
    else
        S_le = S_le + x;
    end
    if isprime(x) && mod(x, 2) == 1
        S_nt_le = S_nt_le + x;
    end
    if round(sqrt(x))^2 == x
        S_cp = S_cp + x;
    end
end
```

**Đáp án:** `S_chan = 36` (2+4+6+8+16), `S_le = 117`, `S_nt_le = 55` (3+5+7+11+29, loại số 2 vì chẵn), `S_cp = 55` (1+4+9+16+25).

**Lỗi hay gặp:** cộng cả số `2` vào `S_nt_le`, hoặc bỏ sót `1` khi tính số chính phương.
