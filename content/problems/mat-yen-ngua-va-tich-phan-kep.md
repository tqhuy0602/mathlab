---
slug: mat-yen-ngua-va-tich-phan-kep
number: 24
title: Mặt yên ngựa 3D và tích phân hai lớp integral2
topic: plot3d
level: 3
source: "Đề 4 · 2023–2024"
tags: [meshgrid, mesh, integral2, plot3d]
starter: |
  % 1. Vẽ mặt yên ngựa z = x^2 - y^2 trên [-2, 2] bước 0.25 bằng mesh
  % 2. Tính tích phân hai lớp V bằng integral2
  V = 0;
---

## Đề bài
Thực hiện đồng thời hai yêu cầu thường gặp trong đề thi cuối kỳ:

1. Tạo lưới `meshgrid` trên miền $[-2, 2] \times [-2, 2]$ với bước `0.25` và vẽ mặt lưới **yên ngựa** $z = x^2 - y^2$ bằng lệnh `mesh(X, Y, Z)` (kèm `xlabel`, `ylabel`, `zlabel`, `title`).
2. Tính thể tích hình trụ cong bằng hàm `integral2` và lưu vào biến `V`:
   $$V = \int_{0}^{1} \int_{0}^{2} (x^2 + y^2)\,dy\,dx$$

## Kết quả mong đợi
- Mặt lưới 3D `mesh` kích thước `17×17` biểu diễn $z = x^2 - y^2$.
- Biến `V ≈ 3.3333` (giá trị chính xác $\frac{10}{3}$).

## Gợi ý 1
Hàm `mesh(X, Y, Z)` vẽ mặt dạng lưới 3D; hàm `integral2(fun, xmin, xmax, ymin, ymax)` tính tích phân bội hai trên hình chữ nhật.

## Gợi ý 2
Truyền hàm ẩn danh hai biến `@(x, y) x.^2 + y.^2` vào `integral2(..., 0, 1, 0, 2)`.

## Gợi ý 3
```matlab
[X, Y] = meshgrid(-2:0.25:2, -2:0.25:2);
Z = X.^2 - Y.^2;
mesh(X, Y, Z);
xlabel('x'); ylabel('y'); zlabel('z'); title('Mat yen ngua');

V = integral2(@(x, y) ..., 0, 1, 0, 2);
```

## Lời giải
```matlab
[X, Y] = meshgrid(-2:0.25:2, -2:0.25:2);
Z = X.^2 - Y.^2;
mesh(X, Y, Z);
xlabel('x');
ylabel('y');
zlabel('z');
title('Mat yen ngua z = x^2 - y^2');

V = integral2(@(x, y) x.^2 + y.^2, 0, 1, 0, 2);
```

**Đáp án:** Mặt lưới `17×17` của $z = x^2 - y^2$ và `V = 10/3 ≈ 3.333333`.

- Dòng 1–7: dựng lưới tọa độ và vẽ mặt yên ngựa bằng `mesh` kèm đầy đủ nhãn trục.
- Dòng 9: tính tích phân hai lớp trên $[0, 1] \times [0, 2]$; về mặt giải tích $\int_0^1 \left[x^2 y + \frac{y^3}{3}\right]_0^2 dx = \int_0^1 \left(2x^2 + \frac{8}{3}\right)dx = \frac{10}{3}$.

**Lỗi hay gặp:**
- Đảo nhầm cận $x$ và $y$ (`0, 2, 0, 1`), cho ra $\frac{14}{3}$ thay vì $\frac{10}{3}$.
- Quên dấu `.` trước `^` trong biểu thức `X.^2 - Y.^2` hoặc `@(x, y) x.^2 + y.^2`.
