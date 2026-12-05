---
slug: loc-va-khop-du-lieu
number: 9
title: Khớp đa thức bậc 2 và lọc sai số đo
topic: matrix
level: 3
source: "Đề 3 · 2023–2024"
tags: [polyfit, polyval, logical, abs]
starter: |
  x = 0:5;
  y = [1.1 2.9 7.2 12.8 21.1 30.9];
  % Khớp đa thức bậc 2, tính yhat và đếm số điểm sai số < 0.15
  p = zeros(1, 3);
  yhat = zeros(size(x));
  dem = 0;
---

## Đề bài
Cho tập dữ liệu thực nghiệm gồm `x = 0:5;` và `y = [1.1 2.9 7.2 12.8 21.1 30.9];`.

Hãy viết chương trình thực hiện các bước sau:
1. Tìm vector hệ số đa thức bậc 2 khớp tốt nhất theo bình phương tối thiểu bằng `polyfit`, lưu vào biến `p`.
2. Tính giá trị dự đoán của đa thức tại các mốc `x` bằng `polyval`, lưu vào biến `yhat`.
3. Đếm số điểm đo có sai số tuyệt đối $|y_i - \hat{y}_i| < 0.15$ và lưu vào biến `dem`.

## Kết quả mong đợi
- `p ≈ [1.0000, 0.9771, 1.0571]` (xấp xỉ $x^2 + x + 1$).
- `yhat ≈ [1.0571, 3.0343, 7.0114, 12.9886, 20.9657, 30.9429]`.
- `dem = 4`.

## Gợi ý 1
Hàm `polyfit(x, y, 2)` trả về vector 3 hệ số $[a_2, a_1, a_0]$ của đa thức $a_2 x^2 + a_1 x + a_0$.

## Gợi ý 2
Dùng `polyval(p, x)` để tính `yhat`, sau đó dùng biểu thức logic `abs(y - yhat) < 0.15` kết hợp `sum`.

## Gợi ý 3
```matlab
x = 0:5;
y = [1.1 2.9 7.2 12.8 21.1 30.9];
p = polyfit(x, y, 2);
yhat = polyval(p, x);
dem = sum(abs(y - yhat) < ...);
```

## Lời giải
```matlab
x = 0:5;
y = [1.1 2.9 7.2 12.8 21.1 30.9];
p = polyfit(x, y, 2);
yhat = polyval(p, x);
dem = sum(abs(y - yhat) < 0.15);
```

**Đáp án:** `p ≈ [1.0000, 0.9771, 1.0571]`, `yhat ≈ [1.0571, 3.0343, 7.0114, 12.9886, 20.9657, 30.9429]`, `dem = 4`.

- Dòng 3: `polyfit(x, y, 2)` khớp đa thức bậc 2 theo phương pháp bình phương tối thiểu.
- Dòng 4: `polyval(p, x)` đánh giá đa thức vừa khớp tại từng điểm trong `x`.
- Dòng 5: biểu thức `abs(y - yhat) < 0.15` tạo vector logic (`1` cho 4 điểm đạt chuẩn, `0` cho 2 điểm ở $x = 2, 3$ có sai số $\approx 0.1886$); hàm `sum` trả về `4`.

**Lỗi hay gặp:**
- Quên dùng `abs(...)` khi so sánh sai số, khiến các điểm có `y - yhat` âm lớn vẫn bị đếm là `< 0.15`.
- Đảo thứ tự tham số `polyval(x, p)` thay vì `polyval(p, x)`.
