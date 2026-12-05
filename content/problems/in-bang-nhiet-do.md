---
slug: in-bang-nhiet-do
number: 3
title: In bảng đổi nhiệt độ với fprintf
topic: basic
level: 1
source: "Slide chương 2"
tags: [fprintf, output, for]
starter: |
  C = [0 20 37 100];
  % Tính F và in từng dòng bằng fprintf
---

## Đề bài
Cho vector nhiệt độ theo độ C là `C = [0 20 37 100];`. Đổi từng giá trị sang độ F bằng công thức $F = 1.8 C + 32$ rồi dùng `fprintf` in ra Command Window đúng 4 dòng theo định dạng:

```text
0 C = 32.0 F
20 C = 68.0 F
37 C = 98.6 F
100 C = 212.0 F
```

Nhớ đặt dấu `;` sau các phép gán để không in thừa tên biến ra Command Window.

## Kết quả mong đợi
Command Window in đúng 4 dòng đổi nhiệt độ với độ C là số nguyên và độ F lấy 1 chữ số thập phân.

## Gợi ý 1
Định dạng `%d` in số nguyên, `%.1f` in số thực làm tròn 1 chữ số thập phân, và `\n` để xuống dòng.

## Gợi ý 2
Dùng `fprintf('%d C = %.1f F\n', C(i), F(i));` trong vòng lặp `for`.

## Gợi ý 3
```matlab
C = [0 20 37 100];
F = 1.8 * C + 32;
for i = 1:length(C)
    fprintf('%d C = %.1f F\n', ..., ...);
end
```

## Lời giải
```matlab
C = [0 20 37 100];
F = 1.8 * C + 32;
for i = 1:length(C)
    fprintf('%d C = %.1f F\n', C(i), F(i));
end
```

**Đáp án Command Window:**
```text
0 C = 32.0 F
20 C = 68.0 F
37 C = 98.6 F
100 C = 212.0 F
```

- Dòng 1–2: khởi tạo `C` và tính vector `F` cùng kích thước.
- Dòng 3–5: duyệt qua từng chỉ số `i` từ `1` đến `length(C)` và gọi `fprintf` để in đúng mẫu.

**Lỗi hay gặp:**
- Quên dấu `;` sau dòng `F = 1.8 * C + 32`, khiến Command Window in thêm `F = ...`.
- Quên ký tự `\n` ở cuối chuỗi định dạng trong `fprintf`.
