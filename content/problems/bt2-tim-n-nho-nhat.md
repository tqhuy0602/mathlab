---
slug: bt2-tim-n-nho-nhat
number: 42
title: "Tìm n nhỏ nhất để tổng chuỗi đạt ngưỡng"
topic: loop
level: 2
source: "BT2.pdf · Bài 14"
tags: [while, tong]
starter: |
  % Tìm n1 và n2 nhỏ nhất thỏa mãn hai bất đẳng thức
  n1 = 0;
  n2 = 0;
---

## Đề bài
Dùng vòng lặp `while` tìm hai số nguyên dương nhỏ nhất `n1` và `n2` sao cho:

1. $\sum_{k=1}^{n_1} \frac{1}{k(k + 3)} \ge \frac{1}{2}$
2. $\sum_{k=1}^{n_2} \frac{k^2}{k^2 + 1} \ge 10$

## Kết quả mong đợi
`n1 = 8` và `n2 = 11`.

## Gợi ý 1
Với mỗi tổng, khởi tạo `S = 0; n = 0;`, lặp `while S < nguong`: tăng `n = n + 1` rồi cộng số hạng thứ `n` vào `S`.

## Gợi ý 2
Chú ý điều kiện dừng là `S >= 0.5` (nên điều kiện lặp là `S < 0.5`) và `S >= 10` (điều kiện lặp `S < 10`).

## Gợi ý 3
```matlab
S1 = 0; n1 = 0;
while S1 < 0.5
    n1 = n1 + 1;
    S1 = S1 + 1 / (n1 * (n1 + 3));
end
S2 = 0; n2 = 0;
while S2 < 10
    n2 = n2 + 1;
    S2 = S2 + n2^2 / (n2^2 + 1);
end
```

## Lời giải
```matlab
S1 = 0;
n1 = 0;
while S1 < 0.5
    n1 = n1 + 1;
    S1 = S1 + 1 / (n1 * (n1 + 3));
end

S2 = 0;
n2 = 0;
while S2 < 10
    n2 = n2 + 1;
    S2 = S2 + n2^2 / (n2^2 + 1);
end
```

**Đáp án:** `n1 = 8` (tổng đạt `0.5104 >= 0.5`), `n2 = 11` (tổng đạt `10.0100 >= 10`).

- Vòng `while` dừng ngay tại chỉ số đầu tiên làm tổng vượt hoặc bằng ngưỡng.

**Lỗi hay gặp:** viết thiếu ngoặc `1 / n1 * (n1 + 3)` khiến phép chia chỉ áp dụng cho `n1`.
