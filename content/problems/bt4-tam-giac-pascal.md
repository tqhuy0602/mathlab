---
slug: bt4-tam-giac-pascal
number: 56
title: "Hàm sinh ma trận tam giác Pascal"
topic: func
level: 3
premium: true
source: "BT_4.pdf · Bài 2"
tags: [function, for, matrix, pascal]
starter: |
  P = tam_giac_pascal(5)
functionFiles:
  tam_giac_pascal.m: |
    function P = tam_giac_pascal(n)
    % Trả về ma trận n x n dạng tam giác dưới chứa n dòng đầu của tam giác Pascal
    P = zeros(n, n);
    end
---

## Đề bài
Viết hàm `P = tam_giac_pascal(n)` trong file `tam_giac_pascal.m` nhận số nguyên dương `n` và trả về ma trận tam giác dưới kích thước $n \times n$ chứa $n$ hàng đầu tiên của tam giác Pascal (các ô phía trên đường chéo chính bằng `0`):

- Hàng `i` ($1 \le i \le n$), cột `j` ($1 \le j \le i$): $P(i, j) = C_{i-1}^{j-1}$, hay $P(i, 1) = P(i, i) = 1$ và $P(i, j) = P(i-1, j-1) + P(i-1, j)$.

## Kết quả mong đợi
Với `n = 4`, `P = [1 0 0 0; 1 1 0 0; 1 2 1 0; 1 3 3 1]`.

## Gợi ý 1
Khởi tạo `P = zeros(n, n);`. Đặt cột 1 và đường chéo chính bằng `1`.

## Gợi ý 2
Với `i = 3:n` và `j = 2:i-1`, dùng công thức truy hồi `P(i, j) = P(i-1, j-1) + P(i-1, j);`.

## Gợi ý 3
```matlab
function P = tam_giac_pascal(n)
P = zeros(n, n);
for i = 1:n
    P(i, 1) = 1;
    P(i, i) = 1;
    for j = 2:i-1
        P(i, j) = P(i - 1, j - 1) + P(i - 1, j);
    end
end
end
```

## Lời giải
```matlab
P = tam_giac_pascal(5)
```
```matlab
% file: tam_giac_pascal.m
function P = tam_giac_pascal(n)
P = zeros(n, n);
for i = 1:n
    P(i, 1) = 1;
    P(i, i) = 1;
    for j = 2:i-1
        P(i, j) = P(i - 1, j - 1) + P(i - 1, j);
    end
end
end
```

**Đáp án mẫu:** `tam_giac_pascal(5)` có hàng cuối là `[1 4 6 4 1]`.

- Quy tắc Pascal $C_{i-1}^{j-1} = C_{i-2}^{j-2} + C_{i-2}^{j-1}$ tránh tính giai thừa nên chạy rất nhanh và chính xác tuyệt đối.
