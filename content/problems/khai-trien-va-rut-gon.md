---
slug: khai-trien-va-rut-gon
number: 25
title: Khai triển đa thức và thay giá trị symbolic
topic: symbolic
level: 1
source: "Slide chương 7"
tags: [syms, expand, subs, double]
starter: |
  syms x
  % Khai triển f = (x + 2)^3 - (x - 1)^2 vào f_exp và tính val tại x = 3
  f_exp = x;
  val = 0;
---

## Đề bài
Khai báo biến ký hiệu `syms x`, xét đa thức:

$$f(x) = (x + 2)^3 - (x - 1)^2$$

Hãy viết chương trình MATLAB:
1. Khai triển `f(x)` bằng hàm `expand` và lưu kết quả symbolic vào biến `f_exp`.
2. Tính giá trị số thực của `f_exp` tại $x = 3$ bằng `subs` kết hợp `double`, lưu vào biến `val`.

## Kết quả mong đợi
- `f_exp` tương đương với $x^3 + 5x^2 + 14x + 7$.
- `val = 121`.

## Gợi ý 1
Khai báo `syms x` trước khi viết biểu thức chứa `x`, sau đó gọi `expand(f)`.

## Gợi ý 2
Dùng `subs(f_exp, x, 3)` để thay `x = 3`, rồi bọc ngoài bằng `double(...)` để nhận kiểu số thực `double`.

## Gợi ý 3
```matlab
syms x
f = (x + 2)^3 - (x - 1)^2;
f_exp = expand(f);
val = double(subs(f_exp, x, ...));
```

## Lời giải
```matlab
syms x
f = (x + 2)^3 - (x - 1)^2;
f_exp = expand(f);
val = double(subs(f_exp, x, 3));
```

**Đáp án:** `f_exp = x^3 + 5*x^2 + 14*x + 7`, `val = 121`.

- Dòng 1: khai báo biến ký hiệu `x`.
- Dòng 2–3: tạo biểu thức `f` và khai triển thành đa thức thu gọn `f_exp`.
- Dòng 4: thay `x = 3` bằng `subs` và ép kiểu sang số thực bằng `double` để được `121`.

**Lỗi hay gặp:**
- Quên khai báo `syms x`, khiến MATLAB báo lỗi biến `x` chưa được định nghĩa (`symbolic-not-declared`).
- Quên hàm `double(...)` quanh `subs(...)`, khiến `val` vẫn có kiểu `sym` thay vì kiểu số `double`.
