---
slug: tinh-giai-thua
number: 10
title: Tính giai thừa bằng vòng lặp for
topic: loop
level: 1
source: "Slide chương 3"
tags: [for, giai-thua]
starter: |
  P = 1;
  % Viết vòng lặp for tính 10!
---

## Đề bài
Viết chương trình tính giai thừa $P = 10! = 1 \times 2 \times \dots \times 10$ bằng vòng lặp `for` và lưu kết quả vào biến `P`. Không sử dụng các hàm có sẵn `factorial` hoặc `prod`.

## Kết quả mong đợi
Biến `P` có giá trị bằng `3628800`.

## Gợi ý 1
Khởi tạo biến tích `P = 1` (không phải `0`), rồi nhân dồn lần lượt với `k = 1, 2, …, 10`.

## Gợi ý 2
Dùng vòng lặp `for k = 1:10` và phép gán tích lũy `P = P * k;`.

## Gợi ý 3
```matlab
P = 1;
for k = 1:10
    P = P * ...;
end
```

## Lời giải
```matlab
P = 1;
for k = 1:10
    P = P * k;
end
```

**Đáp án:** `P = 3628800`.

- Dòng 1: khởi tạo `P = 1` (phần tử đơn vị của phép nhân).
- Dòng 2–4: lặp `k` từ `1` đến `10`, mỗi bước nhân dồn `k` vào `P`.

**Lỗi hay gặp:**
- Khởi tạo `P = 0` giống bài tính tổng, khiến kết quả cuối cùng luôn bằng `0`.
- Dùng `factorial(10)` hoặc `prod(1:10)`, vi phạm yêu cầu phải dùng vòng lặp `for`.
