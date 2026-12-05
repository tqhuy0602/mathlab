---
slug: chuoi-hoi-tu-while
number: 12
title: Xấp xỉ hằng số e bằng vòng lặp while
topic: loop
level: 3
source: "Đề 1 · 2022–2023"
tags: [while, taylor, hoi-tu]
starter: |
  S = 1;
  term = 1;
  n = 0;
  % Dùng vòng lặp while cộng dần số hạng 1/n! đến khi term < 1e-8
---

## Đề bài
Hằng số $e$ được khai triển thành chuỗi Taylor:

$$e = \sum_{k=0}^{\infty} \frac{1}{k!} = 1 + \frac{1}{1!} + \frac{1}{2!} + \frac{1}{3!} + \dots$$

Khởi tạo `S = 1; term = 1; n = 0;`. Viết vòng lặp `while` tiếp tục chạy chừng nào `term >= 1e-8`, trong mỗi bước:
1. Tăng `n = n + 1`.
2. Cập nhật số hạng mới theo quan hệ truy hồi `term = term / n`.
3. Cộng dồn `S = S + term`.

Không sử dụng hàm `exp` hay `factorial`.

## Kết quả mong đợi
- `S ≈ 2.7182818283`
- `n = 12` (vì $\frac{1}{11!} \approx 2.51 \times 10^{-8} \ge 10^{-8}$, còn $\frac{1}{12!} \approx 2.09 \times 10^{-9} < 10^{-8}$).

## Gợi ý 1
Thay vì tính lại `n!` từ đầu ở mỗi bước, nhận xét rằng $\frac{1}{n!} = \frac{1}{(n-1)!} \cdot \frac{1}{n}$.

## Gợi ý 2
Dùng vòng `while term >= 1e-8` với thứ tự cập nhật `n`, `term`, rồi `S`.

## Gợi ý 3
```matlab
S = 1;
term = 1;
n = 0;
while term >= 1e-8
    n = n + 1;
    term = term / n;
    S = S + ...;
end
```

## Lời giải
```matlab
S = 1;
term = 1;
n = 0;
while term >= 1e-8
    n = n + 1;
    term = term / n;
    S = S + term;
end
```

**Đáp án:** `S ≈ 2.7182818283`, `n = 12`.

- Dòng 1–3: khởi tạo tổng ban đầu ứng với số hạng $k = 0$ ($\frac{1}{0!} = 1$).
- Dòng 4: lặp khi số hạng gần nhất vẫn còn $\ge 10^{-8}$.
- Dòng 5–7: tăng chỉ số `n`, chia `term` cho `n` để thu được $\frac{1}{n!}$, rồi cộng vào `S`. Khi `n = 12`, `term ≈ 2.09e-9 < 1e-8` nên vòng lặp kết thúc.

**Lỗi hay gặp:**
- Đặt điều kiện sai thành `while term > 1e-8` hoặc cập nhật `S` trước khi cập nhật `term`, dẫn đến lệch giá trị `n` hoặc cộng dư số hạng `1`.
- Dùng `exp(1)` hoặc `factorial(n)`, vi phạm ràng buộc đề bài.
