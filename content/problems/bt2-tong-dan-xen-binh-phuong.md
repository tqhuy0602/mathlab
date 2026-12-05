---
slug: bt2-tong-dan-xen-binh-phuong
number: 43
title: "Tính tổng đan xen lũy thừa bậc 1 và bậc 2"
topic: loop
level: 2
source: "BT2.pdf · Bài 15"
tags: [for, if, mod, tong]
starter: |
  % Tính hai tổng đan xen S1 và S2
  S1 = 0;
  S2 = 0;
---

## Đề bài
Dùng vòng lặp `for` tính hai tổng đan xen sau và lưu vào `S1`, `S2`:

1. $S_1 = 1 + 3^2 + 5 + 7^2 + 9 + 11^2 + \dots + 9999^2$ (các số lẻ từ `1` đến `9999`: số hạng thứ lẻ giữ nguyên, số hạng thứ chẵn bình phương).
2. $S_2 = 2^2 + 4 + 6^2 + 8 + \dots + 9998^2$ (các số chẵn từ `2` đến `9998`: số hạng thứ lẻ bình phương, số hạng thứ chẵn giữ nguyên).

## Kết quả mong đợi
Cả `S1` và `S2` có giá trị đúng theo quy luật đan xen.

## Gợi ý 1
Với $S_1$: các số `1, 5, 9, ..., 9997` (chia 4 dư 1) giữ nguyên, các số `3, 7, 11, ..., 9999` (chia 4 dư 3) bình phương.

## Gợi ý 2
Với $S_2$: các số `2, 6, 10, ..., 9998` (chia 4 dư 2) bình phương, các số `4, 8, 12, ..., 9996` (chia hết cho 4) giữ nguyên.

## Gợi ý 3
```matlab
S1 = 0;
for k = 1:2:9999
    if mod(k, 4) == 3
        S1 = S1 + k^2;
    else
        S1 = S1 + k;
    end
end
```

## Lời giải
```matlab
S1 = 0;
for k = 1:2:9999
    if mod(k, 4) == 3
        S1 = S1 + k^2;
    else
        S1 = S1 + k;
    end
end

S2 = 0;
for k = 2:2:9998
    if mod(k, 4) == 2
        S2 = S2 + k^2;
    else
        S2 = S2 + k;
    end
end
```

**Đáp án:** kiểm tra đồng dư theo modulo 4 giúp nhận biết cực gọn số hạng nào cần bình phương.

- Ở $S_1$, `9999 mod 4 = 3` nên số hạng cuối là `9999^2` đúng như đề.
- Ở $S_2$, `9998 mod 4 = 2` nên số hạng cuối là `9998^2` đúng như đề.
