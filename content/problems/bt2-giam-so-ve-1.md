---
slug: bt2-giam-so-ve-1
number: 35
title: "Biến đổi số chẵn chia 2, lẻ cộng 1 đến khi về 1"
topic: loop
level: 2
source: "BT2.pdf · Bài 7"
tags: [while, if, mod, input]
starter: |
  n = input('Nhap so nguyen duong n: ');
  buoc = 0;
---

## Đề bài
Nhập vào một số nguyên dương `n` bằng `input`. Dùng vòng lặp `while` thực hiện lặp chừng nào `n > 1`:

- Nếu `n` chẵn thì chia cho `2` (`n = n / 2`).
- Nếu `n` lẻ thì cộng thêm `1` (`n = n + 1`).

Đếm số bước biến đổi và lưu vào biến `buoc`.

## Kết quả mong đợi
Với `n = 6`: $6 \to 3 \to 4 \to 2 \to 1$, nên `buoc = 4`. Với `n = 1`: `buoc = 0`.

## Gợi ý 1
Dùng `while n > 1` kết hợp `if mod(n, 2) == 0 ... else ... end`.

## Gợi ý 2
Mỗi lần cập nhật `n`, tăng `buoc = buoc + 1;`.

## Gợi ý 3
```matlab
n = input('Nhap so nguyen duong n: ');
buoc = 0;
while n > 1
    if mod(n, 2) == 0
        n = n / 2;
    else
        n = n + 1;
    end
    buoc = buoc + 1;
end
```

## Lời giải
```matlab
n = input('Nhap so nguyen duong n: ');
buoc = 0;
while n > 1
    if mod(n, 2) == 0
        n = n / 2;
    else
        n = n + 1;
    end
    buoc = buoc + 1;
end
```

**Đáp án mẫu:** `n = 1 → buoc = 0`, `n = 6 → buoc = 4`, `n = 7 → buoc = 4` ($7\to8\to4\to2\to1$), `n = 15 → buoc = 5`.

- Thuật toán luôn dừng vì khi `n > 1` lẻ thì `n + 1` chẵn và bước sau giảm xuống `(n + 1)/2 < n`.
