---
slug: ve-mat-paraboloid
number: 21
title: Vẽ mặt 3D paraboloid với meshgrid và surf
topic: plot3d
level: 1
source: "Slide chương 6"
tags: [meshgrid, surf, zlabel, plot3d]
starter: |
  % Tạo lưới tọa độ [-3, 3] bước 0.5 và vẽ mặt z = x^2 + y^2 bằng surf
---

## Đề bài
Tạo lưới tọa độ vuông trên miền $[-3, 3] \times [-3, 3]$ với bước `0.5` bằng `meshgrid`, sau đó vẽ mặt cong paraboloid:

$$z = x^2 + y^2$$

bằng lệnh `surf(X, Y, Z)`. Đặt đầy đủ nhãn 3 trục `xlabel`, `ylabel`, `zlabel` và tiêu đề `title`.

## Kết quả mong đợi
Một figure 3D chứa mặt paraboloid kích thước lưới `13×13`, giá trị $z$ từ `0` tại gốc tọa độ tới `18` ở bốn góc, có đủ nhãn trục và tiêu đề.

## Gợi ý 1
`meshgrid(-3:0.5:3, -3:0.5:3)` sinh ra hai ma trận tọa độ `X` và `Y` kích thước `13×13`.

## Gợi ý 2
Dùng toán tử lũy thừa từng phần tử `.^` để tính `Z = X.^2 + Y.^2;`, rồi gọi `surf(X, Y, Z)`.

## Gợi ý 3
```matlab
[X, Y] = meshgrid(-3:0.5:3, -3:0.5:3);
Z = X.^2 + Y.^2;
surf(X, Y, Z);
xlabel('x');
ylabel('y');
zlabel('z');
title('...');
```

## Lời giải
```matlab
[X, Y] = meshgrid(-3:0.5:3, -3:0.5:3);
Z = X.^2 + Y.^2;
surf(X, Y, Z);
xlabel('x');
ylabel('y');
zlabel('z');
title('Mat paraboloid z = x^2 + y^2');
```

**Đáp án:** Mặt 3D kích thước lưới `13×13` với $Z = X^2 + Y^2$ (cực tiểu $z = 0$ tại $(0,0)$, cực đại $z = 18$ tại $(\pm 3, \pm 3)$), kèm đầy đủ `xlabel`, `ylabel`, `zlabel`, `title`.

- Dòng 1: tạo hai ma trận tọa độ `X`, `Y` từ `-3` đến `3` với bước `0.5`.
- Dòng 2: tính cao độ `Z` tại từng nút lưới bằng `.^2`.
- Dòng 3–7: vẽ mặt tô màu bằng `surf` và gắn nhãn đủ 3 trục.

**Lỗi hay gặp:**
- Dùng `X^2 + Y^2` (nhân ma trận) thay vì `X.^2 + Y.^2` (bình phương từng phần tử).
- Quên `meshgrid` và truyền vector 1 chiều trực tiếp vào biểu thức `Z`.
