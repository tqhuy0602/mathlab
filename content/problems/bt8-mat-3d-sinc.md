---
slug: bt8-mat-3d-sinc
number: 93
title: "Vẽ mặt 3D hàm sinc xuyên tâm với surfc"
topic: plot3d
level: 2
source: "BT_8.pdf · Bài 3"
tags: [meshgrid, surfc, sin, sqrt, dot-operator]
starter: |
  % Tạo lưới [-10, 10] x [-10, 10] bước 0.5, tính R và Z = sin(R)./R rồi vẽ bằng surfc
---

## Đề bài
Trên lưới vuông `meshgrid(-10:0.5:10, -10:0.5:10)`, tính khoảng cách xuyên tâm $R = \sqrt{X^2 + Y^2}$ và mặt sóng tròn:

$$Z = \frac{\sin(R)}{R} \quad (\text{quy ước } Z = 1 \text{ tại } R = 0)$$

Vẽ mặt này kèm đường đồng mức bằng lệnh `surfc(X, Y, Z)` cùng đầy đủ `xlabel`, `ylabel`, `zlabel`, `title`.

## Kết quả mong đợi
Ma trận `Z` kích thước `41×41` không có giá trị `NaN` tại gốc `(0, 0)` (giá trị bằng `1`), vẽ bằng `surfc`.

## Gợi ý 1
Để tránh `0 / 0 = NaN` tại $(0, 0)$, có thể tính `R = sqrt(X.^2 + Y.^2) + eps;` hoặc gán `Z = sin(R) ./ R; Z(R == 0) = 1;`.

## Gợi ý 2
Gọi `surfc(X, Y, Z)` để vẽ đồng thời mặt tô màu và các đường đồng mức bên dưới.

## Gợi ý 3
```matlab
[X, Y] = meshgrid(-10:0.5:10, -10:0.5:10);
R = sqrt(X.^2 + Y.^2);
Z = sin(R) ./ R;
Z(R == 0) = 1;
surfc(X, Y, Z);
xlabel('x'); ylabel('y'); zlabel('z'); title('Mat sinc 3D');
```

## Lời giải
```matlab
[X, Y] = meshgrid(-10:0.5:10, -10:0.5:10);
R = sqrt(X.^2 + Y.^2);
Z = sin(R) ./ R;
Z(R == 0) = 1;
surfc(X, Y, Z);
xlabel('x');
ylabel('y');
zlabel('z');
title('Mat z = sin(R)/R');
```

**Đáp án:** tại tâm $(0, 0)$, giới hạn $\lim_{R \to 0} \frac{\sin R}{R} = 1$; gán `Z(R == 0) = 1` (hoặc cộng `eps`) giúp mặt không bị thủng một lỗ ở đỉnh.
