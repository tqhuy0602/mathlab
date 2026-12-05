---
slug: bt3m-dinh-thuc-3x3
number: 75
title: "Hàm tính định thức ma trận 3x3 không dùng det"
topic: func
level: 2
source: "BT3_Matran.pdf · TH Bài 8"
tags: [function, matrix, det]
starter: |
  d = det3([2 1 3; 0 4 -1; 5 2 1])
functionFiles:
  det3.m: |
    function d = det3(A)
    % Tính định thức ma trận 3x3 không dùng hàm det
    d = 0;
    end
---

## Đề bài
Viết hàm `d = det3(A)` trong file `det3.m` tính định thức của một ma trận vuông cấp 3 theo quy tắc Sarrus hoặc khai triển theo hàng 1. **Không dùng** hàm có sẵn `det`.

## Kết quả mong đợi
`det3([2 1 3; 0 4 -1; 5 2 1]) = -53`; `det3(eye(3)) = 1`.

## Gợi ý 1
Khai triển theo hàng 1: $a_{11}(a_{22}a_{33} - a_{23}a_{32}) - a_{12}(a_{21}a_{33} - a_{23}a_{31}) + a_{13}(a_{21}a_{32} - a_{22}a_{31})$.

## Gợi ý 2
Truy xuất phần tử bằng `A(i, j)`.

## Gợi ý 3
```matlab
function d = det3(A)
d = A(1,1)*(A(2,2)*A(3,3) - A(2,3)*A(3,2)) ...
  - A(1,2)*(A(2,1)*A(3,3) - A(2,3)*A(3,1)) ...
  + A(1,3)*(A(2,1)*A(3,2) - A(2,2)*A(3,1));
end
```

## Lời giải
```matlab
d = det3([2 1 3; 0 4 -1; 5 2 1])
```
```matlab
% file: det3.m
function d = det3(A)
d = A(1,1)*(A(2,2)*A(3,3) - A(2,3)*A(3,2)) ...
  - A(1,2)*(A(2,1)*A(3,3) - A(2,3)*A(3,1)) ...
  + A(1,3)*(A(2,1)*A(3,2) - A(2,2)*A(3,1));
end
```

**Đáp án mẫu:** `det3([2 1 3; 0 4 -1; 5 2 1]) = -53`, `det3([1 2 3; 4 5 6; 7 8 9]) = 0`.

- Dấu `...` cho phép xuống dòng nối tiếp một biểu thức dài trong MATLAB.
