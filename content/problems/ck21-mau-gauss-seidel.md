---
slug: ck21-mau-gauss-seidel
number: 130
title: "Mẫu đề 1 (2021–2022): Thuật toán lặp Gauss-Seidel giải Ax = b"
topic: func
level: 3
premium: true
source: "Mẫu đề 1 · 2021–2022"
tags: [function, while, for, linalg]
starter: |
  A = [4 -1 0; -1 4 -1; 0 -1 3];
  b = [15; 10; 10];
  x = TT_Gauss_Seidel(A, b, [0; 0; 0], 1e-6, 50)
functionFiles:
  TT_Gauss_Seidel.m: |
    function x = TT_Gauss_Seidel(A, b, x0, TOL, maxit)
    % Cài đặt thuật toán Gauss-Seidel dừng khi norm(x - x0, 1) <= TOL
    x = x0;
    end
---

## Đề bài
Câu 5 — Đề thi thử 2021–2022: viết hàm `x = TT_Gauss_Seidel(A, b, x0, TOL, maxit)` trong file `TT_Gauss_Seidel.m` giải gần đúng hệ $Ax = b$ theo thuật toán **Gauss-Seidel**:

- Bước 1: `k = 1; n = length(x0); x = x0(:);`
- Bước 2: chừng nào `k <= maxit`:
  - Với mỗi `i = 1:n`, cập nhật:
    $$x_i = \frac{1}{a_{ii}}\left(b_i - \sum_{j=1}^{i-1} a_{ij} x_j - \sum_{j=i+1}^{n} a_{ij} x_{0j}\right)$$
  - Nếu $\|x - x_0\|_1 = \sum |x_i - x_{0i}| \le \text{TOL}$ thì `break`; ngược lại đặt `k = k + 1; x0 = x;`.

## Kết quả mong đợi
Với hệ chéo trội $A = [4 -1 0; -1 4 -1; 0 -1 3]$, $b = [15; 10; 10]$: nghiệm hội tụ về `x = [5; 5; 5]`.

## Gợi ý 1
Khởi tạo `x = x0(:); x0 = x0(:); b = b(:);` để đảm bảo dạng vector cột.

## Gợi ý 2
Trong vòng `for i = 1:n`, dùng hai tổng (hoặc tích vô hướng `A(i, 1:i-1)*x(1:i-1)` và `A(i, i+1:n)*x0(i+1:n)`).

## Gợi ý 3
```matlab
function x = TT_Gauss_Seidel(A, b, x0, TOL, maxit)
n = length(x0); x0 = x0(:); b = b(:); x = x0; k = 1;
while k <= maxit
    for i = 1:n
        s1 = 0; for j = 1:i-1, s1 = s1 + A(i,j)*x(j); end
        s2 = 0; for j = i+1:n, s2 = s2 + A(i,j)*x0(j); end
        x(i) = (b(i) - s1 - s2) / A(i,i);
    end
    if sum(abs(x - x0)) <= TOL, break; end
    k = k + 1; x0 = x;
end
end
```

## Lời giải
```matlab
A = [4 -1 0; -1 4 -1; 0 -1 3];
b = [15; 10; 10];
x = TT_Gauss_Seidel(A, b, [0; 0; 0], 1e-6, 50)
```
```matlab
% file: TT_Gauss_Seidel.m
function x = TT_Gauss_Seidel(A, b, x0, TOL, maxit)
n = length(x0);
x0 = x0(:);
b = b(:);
x = x0;
k = 1;
while k <= maxit
    for i = 1:n
        s1 = 0;
        for j = 1:i-1
            s1 = s1 + A(i, j) * x(j);
        end
        s2 = 0;
        for j = i+1:n
            s2 = s2 + A(i, j) * x0(j);
        end
        x(i) = (b(i) - s1 - s2) / A(i, i);
    end
    if sum(abs(x - x0)) <= TOL
        break;
    end
    k = k + 1;
    x0 = x;
end
end
```

**Đáp án mẫu:** trên hệ $3\times 3$ chéo trội, thuật toán hội tụ nhanh về nghiệm đúng `[5; 5; 5]` sau 12 bước lặp.
