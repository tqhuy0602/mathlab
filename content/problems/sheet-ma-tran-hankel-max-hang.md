---
slug: sheet-ma-tran-hankel-max-hang
number: 138
title: "Hàm tạo ma trận Hankel và giữ cực đại mỗi hàng"
topic: func
level: 2
source: "Sheet · Chương 3 Bài 38 & 46"
tags: [function, matrix, max]
starter: |
  H = hankel_sum(4)
  a = [0 2 1; 3 1 0; 4 6 4; 2 0 2];
  % Tạo ma trận b chỉ giữ các phần tử đạt giá trị lớn nhất trên từng hàng của a, còn lại bằng 0
  b = zeros(size(a));
functionFiles:
  hankel_sum.m: |
    function A = hankel_sum(N)
    % Tạo ma trận N x N có A(i, j) = i + j - 1
    A = zeros(N, N);
    end
---

## Đề bài
Thực hiện hai bài ma trận kinh điển ở Chương 3:

1. Viết hàm `A = hankel_sum(N)` trong file `hankel_sum.m` tạo ma trận $N \times N$ với $A(i, j) = i + j - 1$ (dòng 1 là `1..N`, dòng 2 là `2..N+1`, ...).
2. Trong script chính, với `a = [0 2 1; 3 1 0; 4 6 4; 2 0 2];`, tạo ma trận `b` cùng kích thước chỉ giữ lại các phần tử **đạt giá trị lớn nhất trên hàng của nó** (kể cả khi có nhiều cực đại bằng nhau như hàng 4), các vị trí khác bằng `0`.

## Kết quả mong đợi
`hankel_sum(3) = [1 2 3; 2 3 4; 3 4 5]`; `b = [0 2 0; 3 0 0; 0 6 0; 2 0 2]`.

## Gợi ý 1
Trong `hankel_sum.m`, có thể dùng 2 vòng `for` gán `A(i, j) = i + j - 1` hoặc `(1:N)' + (0:N-1)`.

## Gợi ý 2
Với `b`, tìm cực đại từng hàng `rmax = max(a, [], 2);`, rồi dùng `b = a .* (a == repmat(rmax, 1, size(a, 2)));`.

## Gợi ý 3
```matlab
a = [0 2 1; 3 1 0; 4 6 4; 2 0 2];
b = zeros(size(a));
for i = 1:size(a, 1)
    m = max(a(i, :));
    b(i, a(i, :) == m) = m;
end
```

## Lời giải
```matlab
H = hankel_sum(4);
a = [0 2 1; 3 1 0; 4 6 4; 2 0 2];
b = zeros(size(a));
for i = 1:size(a, 1)
    m = max(a(i, :));
    b(i, a(i, :) == m) = m;
end
```
```matlab
% file: hankel_sum.m
function A = hankel_sum(N)
A = zeros(N, N);
for i = 1:N
    for j = 1:N
        A(i, j) = i + j - 1;
    end
end
end
```

**Đáp án:** `b = [0 2 0; 3 0 0; 0 6 0; 2 0 2]` (ở hàng 4, cả hai số `2` đều đạt cực đại nên cùng được giữ lại).
