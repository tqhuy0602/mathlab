---
slug: bt2-tong-chia-het-3
number: 32
title: "Tổng các số chia hết cho 3 nhỏ hơn 50 bằng hai cách"
topic: loop
level: 1
source: "BT2.pdf · Bài 4"
tags: [for, if, mod]
starter: |
  % Cách 1: bước nhảy 3
  S1 = 0;
  % Cách 2: kiểm tra mod(k, 3) == 0
  S2 = 0;
---

## Đề bài
Viết chương trình dùng vòng lặp `for` tính tổng các số nguyên dương chia hết cho 3 và **nhỏ hơn 50** bằng **hai cách**:

1. Cách 1 (dùng bước nhảy `3`): lưu vào `S1`.
2. Cách 2 (duyệt từ `1` đến `49` và kiểm tra bằng `if` với `mod`): lưu vào `S2`.

## Kết quả mong đợi
`S1 = 408` và `S2 = 408`.

## Gợi ý 1
Các số dương chia hết cho 3 và nhỏ hơn 50 là `3, 6, 9, ..., 48`.

## Gợi ý 2
Cách 1 dùng `for k = 3:3:48`; Cách 2 dùng `for k = 1:49` kết hợp `if mod(k, 3) == 0`.

## Gợi ý 3
```matlab
S1 = 0;
for k = 3:3:48
    S1 = S1 + k;
end
S2 = 0;
for k = 1:49
    if mod(k, 3) == 0
        S2 = S2 + k;
    end
end
```

## Lời giải
```matlab
S1 = 0;
for k = 3:3:48
    S1 = S1 + k;
end

S2 = 0;
for k = 1:49
    if mod(k, 3) == 0
        S2 = S2 + k;
    end
end
```

**Đáp án:** `S1 = 408`, `S2 = 408` (gồm 16 số từ 3 đến 48: $3 \times \frac{16 \cdot 17}{2} = 408$).

- Cả hai cách đều cho cùng một tổng, minh họa cách rút gọn vòng lặp bằng bước nhảy.

**Lỗi hay gặp:** duyệt tới `50` không ảnh hưởng kết quả bài này nhưng nếu đề là chia hết cho 5 thì sẽ cộng thừa `50`.
