---
slug: bt4-so-hoan-hao
number: 59
title: "Tìm tất cả các số hoàn hảo nhỏ hơn 1000"
topic: loop
level: 2
source: "BT_4.pdf · Bài 5"
tags: [for, if, mod]
starter: |
  % Lưu các số hoàn hảo < 1000 vào vector hàng ds
  ds = [];
---

## Đề bài
Một số nguyên dương $n$ được gọi là **số hoàn hảo** nếu tổng các ước nguyên dương thực sự (nhỏ hơn $n$) của nó bằng chính nó (ví dụ $6 = 1 + 2 + 3$).

Dùng vòng lặp `for` tìm tất cả các số hoàn hảo nhỏ hơn `1000` theo thứ tự tăng dần và lưu vào vector hàng `ds`.

## Kết quả mong đợi
`ds = [6 28 496]`.

## Gợi ý 1
Duyệt `n` từ `2` đến `999`. Với mỗi `n`, tính tổng `s` của các ước `d` từ `1` đến `floor(n/2)` thỏa `mod(n, d) == 0`.

## Gợi ý 2
Nếu `s == n`, ghép thêm vào cuối danh sách: `ds = [ds, n];`.

## Gợi ý 3
```matlab
ds = [];
for n = 2:999
    s = 0;
    for d = 1:floor(n/2)
        if mod(n, d) == 0, s = s + d; end
    end
    if s == n, ds = [ds, n]; end
end
```

## Lời giải
```matlab
ds = [];
for n = 2:999
    s = 0;
    for d = 1:floor(n/2)
        if mod(n, d) == 0
            s = s + d;
        end
    end
    if s == n
        ds = [ds, n];
    end
end
```

**Đáp án:** `ds = [6 28 496]`.

- Dưới 1000 chỉ có đúng 3 số hoàn hảo là $6 = 1+2+3$, $28 = 1+2+4+7+14$ và $496$.

**Lỗi hay gặp:** duyệt `d` tới `n` (tính luôn chính `n` vào tổng ước), khiến không tìm thấy số nào.
