---
slug: bt7-ham-ve-hinh-tron
number: 91
title: "Hàm vẽ đường tròn từ tọa độ tâm và bán kính"
topic: func
level: 2
source: "BT_7.pdf · Bài 11"
tags: [function, plot, axis, cos, sin]
starter: |
  X = hinhtron([0 0], 4);
functionFiles:
  hinhtron.m: |
    function X = hinhtron(X0, r)
    % Vẽ đường tròn tâm X0 = [a b], bán kính r và trả ma trận 2x100 tọa độ [x; y]
    X = zeros(2, 100);
    end
---

## Đề bài
Viết hàm `X = hinhtron(X0, r)` trong file `hinhtron.m` nhận tọa độ tâm `X0 = [a b]` và bán kính `r`:

1. Tạo 100 góc `t = linspace(0, 2*pi, 100);`.
2. Tính $x = a + r\cos(t)$ và $y = b + r\sin(t)$, ghép thành ma trận đầu ra `X = [x; y]` (kích thước `2×100`).
3. Vẽ đường tròn bằng `plot(x, y)`, gọi `axis equal`, bật `grid on` và đặt `xlabel`, `ylabel`, `title`.

## Kết quả mong đợi
`hinhtron([0 0], 4)` vẽ hình tròn bán kính `4` không bị méo (nhờ `axis equal`) và trả về ma trận `2×100`.

## Gợi ý 1
Tách tọa độ tâm: `a = X0(1); b = X0(2);`.

## Gợi ý 2
Dùng phương trình tham số $x = a + r\cos(t), y = b + r\sin(t)$ sẽ vẽ trọn vẹn cả hai nửa đường tròn mà không cần chia dấu $\pm\sqrt{\dots}$.

## Gợi ý 3
```matlab
function X = hinhtron(X0, r)
t = linspace(0, 2*pi, 100);
x = X0(1) + r * cos(t);
y = X0(2) + r * sin(t);
X = [x; y];
plot(x, y); axis equal; grid on; xlabel('x'); ylabel('y'); title('Hinh tron');
end
```

## Lời giải
```matlab
X = hinhtron([0 0], 4);
```
```matlab
% file: hinhtron.m
function X = hinhtron(X0, r)
t = linspace(0, 2*pi, 100);
x = X0(1) + r * cos(t);
y = X0(2) + r * sin(t);
X = [x; y];
plot(x, y);
axis equal;
grid on;
xlabel('x');
ylabel('y');
title('Hinh tron');
end
```

**Đáp án mẫu:** tại `t = 0`, điểm đầu là $(a + r, b)$; tại `t = pi/2`, điểm trên cùng là $(a, b + r)$. Lệnh `axis equal` giữ tỉ lệ trục 1:1 để đường tròn không thành hình elip.
