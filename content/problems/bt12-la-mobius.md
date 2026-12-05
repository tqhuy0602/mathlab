---
slug: bt12-la-mobius
number: 113
title: "Vẽ dải Möbius 3D bằng phương trình tham số"
topic: plot3d
level: 3
premium: true
source: "BT_12.pdf · Bài 2c"
tags: [meshgrid, surf, parametric, plot3d]
starter: |
  % Vẽ dải Möbius với a = 2, s in [0, 2*pi] (40 điểm), t in [-1, 1] (15 điểm) bằng surf
---

## Đề bài
Vẽ **dải Möbius** trong không gian 3D với tham số `a = 2`, `s = linspace(0, 2*pi, 40);`, `t = linspace(-1, 1, 15);`:

$$x = (a + t\cos(s/2))\cos(s), \quad y = (a + t\cos(s/2))\sin(s), \quad z = t\sin(s/2)$$

Dùng `[S, T] = meshgrid(s, t)` và vẽ bằng `surf(X, Y, Z)`, thêm `xlabel`, `ylabel`, `zlabel`, `title`.

## Kết quả mong đợi
Mặt Möbius lưới `15×40` xoắn nửa vòng khép kín, vẽ bằng `surf`.

## Gợi ý 1
Đặt `R = a + T .* cos(S / 2);` rồi tính `X = R .* cos(S); Y = R .* sin(S); Z = T .* sin(S / 2);`.

## Gợi ý 2
Gọi `surf(X, Y, Z)` cùng 3 nhãn trục và tiêu đề.

## Gợi ý 3
```matlab
a = 2;
s = linspace(0, 2*pi, 40); t = linspace(-1, 1, 15);
[S, T] = meshgrid(s, t);
X = (a + T .* cos(S/2)) .* cos(S);
Y = (a + T .* cos(S/2)) .* sin(S);
Z = T .* sin(S/2);
surf(X, Y, Z); xlabel('x'); ylabel('y'); zlabel('z'); title('Dai Mobius');
```

## Lời giải
```matlab
a = 2;
s = linspace(0, 2*pi, 40);
t = linspace(-1, 1, 15);
[S, T] = meshgrid(s, t);
X = (a + T .* cos(S / 2)) .* cos(S);
Y = (a + T .* cos(S / 2)) .* sin(S);
Z = T .* sin(S / 2);
surf(X, Y, Z);
xlabel('x');
ylabel('y');
zlabel('z');
title('Dai Mobius');
```

**Đáp án:** dải Möbius chỉ có một mặt duy nhất do góc xoắn đi nửa vòng `s/2` khi `s` quay đủ `2*pi`.
