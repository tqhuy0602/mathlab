---
slug: bt2-tong-long-nhau
number: 31
title: "Tính tổng lồng nhau hai vòng for"
topic: loop
level: 2
source: "BT2.pdf · Bài 3"
tags: [for, nested-loop, tong]
starter: |
  S = 0;
  % Tính tổng S = sum_{k=1}^{20} s_k với s_k = sum_{l=1}^{k} l
---

## Đề bài
Dùng vòng lặp `for` tính tổng lồng nhau sau và lưu vào biến `S`:

$$S = \sum_{k=1}^{20} s_k, \quad \text{với } s_k = \sum_{l=1}^{k} l$$

## Kết quả mong đợi
Biến `S = 1540`.

## Gợi ý 1
Với mỗi `k` từ `1` đến `20`, tính `sk = 1 + 2 + ... + k` rồi cộng `sk` vào `S`.

## Gợi ý 2
Có thể lồng hai vòng `for` (`k = 1:20` và `l = 1:k`) hoặc cộng dồn `sk = sk + k; S = S + sk;`.

## Gợi ý 3
```matlab
S = 0;
for k = 1:20
    sk = 0;
    for l = 1:k
        sk = sk + l;
    end
    S = S + sk;
end
```

## Lời giải
```matlab
S = 0;
for k = 1:20
    sk = 0;
    for l = 1:k
        sk = sk + l;
    end
    S = S + sk;
end
```

**Đáp án:** `S = 1540` (đúng bằng công thức tổ hợp $\frac{20 \cdot 21 \cdot 22}{6} = 1540$).

- Với mỗi `k`, vòng trong tính tổng tam giác $s_k = \sum_{l=1}^k l$, sau đó vòng ngoài cộng dồn vào `S`.

**Lỗi hay gặp:** quên đặt lại `sk = 0` ở đầu mỗi lần lặp `k`.
