---
slug: bt2-tong-phan-thuc
number: 30
title: "Tính tổng phân thức k^2/(k-1)"
topic: loop
level: 1
source: "BT2.pdf · Bài 2"
tags: [for, tong]
starter: |
  S = 0;
  % Dùng vòng lặp for tính tổng từ k = 5 đến 20
---

## Đề bài
Dùng vòng lặp `for` tính tổng sau và lưu kết quả vào biến `S`:

$$S = \sum_{k=5}^{20} \frac{k^2}{k - 1}$$

## Kết quả mong đợi
Biến `S` có giá trị xấp xỉ `217.7144`.

## Gợi ý 1
Biến đếm `k` chạy từ `5` đến `20`, mỗi bước cộng thêm `k^2 / (k - 1)`.

## Gợi ý 2
Dùng `for k = 5:20` và `S = S + k^2 / (k - 1);`.

## Gợi ý 3
```matlab
S = 0;
for k = 5:20
    S = S + k^2 / (...);
end
```

## Lời giải
```matlab
S = 0;
for k = 5:20
    S = S + k^2 / (k - 1);
end
```

**Đáp án:** `S ≈ 217.714406`.

- Vòng lặp chạy 16 số hạng từ `k = 5` đến `k = 20`, mỗi bước cộng `k^2 / (k - 1)` vào `S`.

**Lỗi hay gặp:** viết `k^2 / k - 1` thiếu ngoặc ở mẫu số `(k - 1)`.
