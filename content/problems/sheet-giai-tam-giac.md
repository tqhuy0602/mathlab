---
slug: sheet-giai-tam-giac
number: 136
title: "Hàm sss(a, b, c) tính ba góc tam giác theo định lý cosin"
topic: func
level: 2
source: "Sheet · Chương 2 Bài 24"
tags: [function, acosd, nargout]
starter: |
  [A, B, C] = sss(3, 4, 5)
functionFiles:
  sss.m: |
    function [A, B, C] = sss(a, b, c)
    % Tính 3 góc A, B, C (đơn vị độ) đối diện 3 cạnh a, b, c
    A = 0; B = 0; C = 0;
    end
---

## Đề bài
Viết hàm `[A, B, C] = sss(a, b, c)` trong file `sss.m` nhận độ dài 3 cạnh hợp lệ của một tam giác và trả về số đo 3 góc đối diện `A, B, C` (đơn vị **độ**) theo định lý cosin:

$$\cos A = \frac{b^2 + c^2 - a^2}{2bc}, \quad \cos B = \frac{a^2 + c^2 - b^2}{2ac}, \quad C = 180^\circ - A - B$$

## Kết quả mong đợi
`sss(3, 4, 5) → [36.8699, 53.1301, 90]`; `sss(5, 5, 5) → [60, 60, 60]`.

## Gợi ý 1
Hàm `acosd` trả về giá trị $\arccos$ trực tiếp theo đơn vị độ.

## Gợi ý 2
Nhớ dấu ngoặc quanh mẫu số `(2 * b * c)`.

## Gợi ý 3
```matlab
function [A, B, C] = sss(a, b, c)
A = acosd((b^2 + c^2 - a^2) / (2 * b * c));
B = acosd((a^2 + c^2 - b^2) / (2 * a * c));
C = 180 - A - B;
end
```

## Lời giải
```matlab
[A, B, C] = sss(3, 4, 5)
```
```matlab
% file: sss.m
function [A, B, C] = sss(a, b, c)
A = acosd((b^2 + c^2 - a^2) / (2 * b * c));
B = acosd((a^2 + c^2 - b^2) / (2 * a * c));
C = 180 - A - B;
end
```

**Đáp án mẫu:** tam giác đều `(5, 5, 5)` cho `60, 60, 60`; tam giác vuông `(3, 4, 5)` cho góc `C = 90°`.
