---
slug: day-fibonacci
number: 11
title: Dãy Fibonacci và tổng số lẻ
topic: loop
level: 2
source: "Đề 2 · 2020–2021"
tags: [for, if, mod, fibonacci]
starter: |
  F = zeros(1, 15);
  F(1) = 1;
  F(2) = 1;
  S_le = 0;
  % Hoàn thiện dãy F và tính tổng các phần tử lẻ S_le
---

## Đề bài
Viết chương trình MATLAB thực hiện hai yêu cầu:

1. Dùng vòng lặp `for` xây dựng vector hàng `F` gồm **15 số Fibonacci đầu tiên**, biết $F(1) = 1$, $F(2) = 1$, và $F(k) = F(k - 1) + F(k - 2)$ với $k = 3, \dots, 15$.
2. Dùng vòng lặp kết hợp câu lệnh điều kiện `if` để tính tổng các phần tử **lẻ** trong `F`, lưu kết quả vào biến `S_le`.

## Kết quả mong đợi
- `F = [1 1 2 3 5 8 13 21 34 55 89 144 233 377 610]`
- `S_le = 798`

## Gợi ý 1
Tính lần lượt `F(3)` đến `F(15)` bằng vòng lặp `for k = 3:15`. Một số nguyên là số lẻ khi chia cho `2` có số dư bằng `1`.

## Gợi ý 2
Dùng hàm `mod(F(k), 2) == 1` trong câu lệnh `if` để kiểm tra tính lẻ.

## Gợi ý 3
```matlab
F = zeros(1, 15);
F(1) = 1;
F(2) = 1;
for k = 3:15
    F(k) = F(k - 1) + F(k - 2);
end
S_le = 0;
for k = 1:15
    if mod(F(k), 2) == 1
        S_le = S_le + ...;
    end
end
```

## Lời giải
```matlab
F = zeros(1, 15);
F(1) = 1;
F(2) = 1;
for k = 3:15
    F(k) = F(k - 1) + F(k - 2);
end

S_le = 0;
for k = 1:length(F)
    if mod(F(k), 2) == 1
        S_le = S_le + F(k);
    end
end
```

**Đáp án:** `F = [1 1 2 3 5 8 13 21 34 55 89 144 233 377 610]`, `S_le = 798`.

- Dòng 1–6: cấp phát trước vector `F` kích thước `1×15`, gán hai phần tử đầu bằng `1`, rồi lặp `k` từ `3` đến `15`.
- Dòng 8–13: duyệt toàn bộ 15 phần tử của `F`; nếu `mod(F(k), 2) == 1` thì cộng `F(k)` vào `S_le`.

**Lỗi hay gặp:**
- Bắt đầu vòng lặp tính tổng số lẻ từ `k = 3`, bỏ sót `F(1) = 1` và `F(2) = 1` (cho ra `796` thay vì `798`).
- Viết nhầm dấu gán `=` thay vì so sánh `==` trong điều kiện `if`.
