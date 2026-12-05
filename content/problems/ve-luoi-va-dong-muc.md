---
slug: ve-luoi-va-dong-muc
number: 23
title: Vẽ đường đồng mức với contour
topic: plot3d
level: 2
source: "Đề 3 · 2022–2023"
tags: [meshgrid, contour, exp, dot-operator]
starter: |
  % Tạo lưới [-2, 2] bước 0.25, tính Z và vẽ đường đồng mức bằng contour
---

## Đề bài
Tạo lưới tọa độ vuông trên miền $[-2, 2] \times [-2, 2]$ với bước `0.25` bằng `meshgrid`. Tính ma trận cao độ `Z` của hàm hai biến:

$$Z = X \cdot e^{-(X^2 + Y^2)}$$

Sau đó vẽ biểu đồ đường đồng mức bằng `contour(X, Y, Z, 12)` (12 mức), kèm đầy đủ `xlabel`, `ylabel`, `title`.

## Kết quả mong đợi
- Ma trận `Z` kích thước `17×17`, đạt cực đại tại $x = \frac{1}{\sqrt{2}}, y = 0$ và cực tiểu tại $x = -\frac{1}{\sqrt{2}}, y = 0$.
- 1 figure chứa biểu đồ đường đồng mức `contour` có nhãn trục và tiêu đề.

## Gợi ý 1
Cả phép nhân giữa `X` và `exp(...)` lẫn phép bình phương `X`, `Y` đều phải dùng toán tử từng phần tử (`.*`, `.^`).

## Gợi ý 2
Dùng `[X, Y] = meshgrid(-2:0.25:2, -2:0.25:2);` và `contour(X, Y, Z, 12);`.

## Gợi ý 3
```matlab
[X, Y] = meshgrid(-2:0.25:2, -2:0.25:2);
Z = X .* exp(-(X.^2 + Y.^2));
contour(X, Y, Z, 12);
xlabel('x');
ylabel('y');
title('...');
```

## Lời giải
```matlab
[X, Y] = meshgrid(-2:0.25:2, -2:0.25:2);
Z = X .* exp(-(X.^2 + Y.^2));
contour(X, Y, Z, 12);
xlabel('x');
ylabel('y');
title('Duong dong muc z = x*exp(-(x^2+y^2))');
```

**Đáp án:** Ma trận `Z` kích thước `17×17` và biểu đồ 12 đường đồng mức đối xứng phản dấu qua trục $Oy$.

- Dòng 1: tạo lưới `17×17` trên $[-2, 2] \times [-2, 2]$.
- Dòng 2: tính `Z` bằng toán tử `.*` và `.^` để tránh lỗi nhân ma trận.
- Dòng 3–6: gọi `contour(X, Y, Z, 12)` và đặt nhãn trục, tiêu đề.

**Lỗi hay gặp:**
- Dùng `X * exp(...)` thay vì `X .* exp(...)`, làm biến dạng hoàn toàn bề mặt.
- Dùng `surf` thay cho `contour`, dẫn đến sai loại biểu đồ yêu cầu.
