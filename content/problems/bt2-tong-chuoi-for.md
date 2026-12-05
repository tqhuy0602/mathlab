---
slug: bt2-tong-chuoi-for
number: 41
title: "Tính 4 tổng chuỗi bằng vòng lặp for"
topic: loop
level: 2
source: "BT2.pdf · Bài 13"
tags: [for, tong]
starter: |
  % Tính 4 tổng S1, S2, S3, S4 bằng vòng lặp for
  S1 = 0;
  S2 = 0;
  S3 = 0;
  S4 = 0;
---

## Đề bài
Dùng vòng lặp `for` tính 4 tổng sau và lưu vào các biến `S1`, `S2`, `S3`, `S4`:

1. $S_1 = \sum_{k=1}^{20} \frac{k^2}{k + k^2 + k^3}$
2. $S_2 = \sum_{k=5}^{20} \frac{k^2}{k^2 - 1}$
3. $S_3 = 1^2 + 2^3 + 3^4 + \dots + 10^{11} = \sum_{k=1}^{10} k^{k+1}$
4. $S_4 = 1^1 + 3^2 + 5^3 + \dots + 21^{11} = \sum_{k=1}^{11} (2k - 1)^k$

## Kết quả mong đợi
Cả 4 biến `S1`, `S2`, `S3`, `S4` lưu đúng giá trị tổng tương ứng.

## Gợi ý 1
Xác định đúng số hạng tổng quát và cận chạy cho từng tổng: $S_3$ có $k = 1..10$ với $k^{k+1}$; $S_4$ có $k = 1..11$ với $(2k-1)^k$.

## Gợi ý 2
Viết từng vòng `for` riêng biệt, khởi tạo mỗi biến tổng bằng `0` trước khi cộng dồn.

## Gợi ý 3
```matlab
S1 = 0; for k = 1:20; S1 = S1 + k^2 / (k + k^2 + k^3); end
S2 = 0; for k = 5:20; S2 = S2 + k^2 / (k^2 - 1); end
S3 = 0; for k = 1:10; S3 = S3 + k^(k + 1); end
S4 = 0; for k = 1:11; S4 = S4 + (2*k - 1)^k; end
```

## Lời giải
```matlab
S1 = 0;
for k = 1:20
    S1 = S1 + k^2 / (k + k^2 + k^3);
end

S2 = 0;
for k = 5:20
    S2 = S2 + k^2 / (k^2 - 1);
end

S3 = 0;
for k = 1:10
    S3 = S3 + k^(k + 1);
end

S4 = 0;
for k = 1:11
    S4 = S4 + (2*k - 1)^k;
end
```

**Đáp án:** kiểm tra chi tiết 4 tổng từ bốn vòng `for` độc lập.

- Dễ nhận ra quy luật số mũ ở $S_3$ là $k^{k+1}$ và ở $S_4$ là $(2k-1)^k$ với $k = 1..11$ (vì $2\cdot 11 - 1 = 21$).

**Lỗi hay gặp:** quên ngoặc quanh `(k + k^2 + k^3)` hoặc `(k^2 - 1)` ở mẫu số.
