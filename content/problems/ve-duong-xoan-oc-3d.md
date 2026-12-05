---
slug: ve-duong-xoan-oc-3d
number: 22
title: Vẽ đường xoắn ốc 3D bằng plot3
topic: plot3d
level: 2
source: "Đề 1 · 2022–2023"
tags: [plot3, linspace, zlabel, plot3d]
starter: |
  t = linspace(0, 6*pi, 200);
  % Tính x, y, z và vẽ đường xoắn ốc 3D màu đỏ nét liền bằng plot3
---

## Đề bài
Cho tham số `t = linspace(0, 6*pi, 200);`. Tính tọa độ đường xoắn ốc trong không gian 3 chiều:

$$x = \cos(t), \quad y = \sin(t), \quad z = t$$

Sau đó vẽ đường cong này bằng lệnh `plot3` với **màu đỏ, nét liền** (`'r-'`), bật lưới `grid on`, và gắn đầy đủ `xlabel`, `ylabel`, `zlabel`, `title`.

## Kết quả mong đợi
- Các vector `x`, `y`, `z` có kích thước `1×200`.
- 1 figure chứa 1 đường cong 3D màu đỏ nét liền quay 3 vòng quanh trục $Oz$, bật lưới và đủ nhãn trục.

## Gợi ý 1
Hàm `plot3(x, y, z, LineSpec)` hoạt động tương tự `plot` nhưng nhận thêm tọa độ `z`.

## Gợi ý 2
Dùng `plot3(x, y, z, 'r-')`, `grid on`, `xlabel`, `ylabel`, `zlabel`, `title`.

## Gợi ý 3
```matlab
t = linspace(0, 6*pi, 200);
x = cos(t);
y = sin(t);
z = t;
plot3(x, y, z, '...');
grid on;
xlabel('x'); ylabel('y'); zlabel('z'); title('Duong xoan oc 3D');
```

## Lời giải
```matlab
t = linspace(0, 6*pi, 200);
x = cos(t);
y = sin(t);
z = t;
plot3(x, y, z, 'r-');
grid on;
xlabel('x');
ylabel('y');
zlabel('z');
title('Duong xoan oc 3D');
```

**Đáp án:** Các vector `x = cos(t)`, `y = sin(t)`, `z = t` kích thước `1×200`; figure 3D có 1 đường `'r-'` với đầy đủ lưới và nhãn trục.

- Dòng 1–4: tính tọa độ 200 điểm trên đường xoắn ốc đi qua 3 vòng tròn ($6\pi$).
- Dòng 5–10: gọi `plot3` với định dạng `'r-'`, bật lưới và đặt nhãn 3 trục cùng tiêu đề.

**Lỗi hay gặp:**
- Dùng `plot` (2D) thay vì `plot3` (3D).
- Quên lưu kết quả vào đúng tên biến `x`, `y`, `z` như đề bài quy định.
