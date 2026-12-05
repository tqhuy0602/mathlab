---
slug: ve-do-thi-ham-sin
number: 17
title: Vẽ đồ thị 2D hàm y = sin(x)
topic: plot2d
level: 1
source: "Slide chương 5"
tags: [plot, linspace, xlabel, ylabel, title, grid]
starter: |
  x = linspace(0, 2*pi, 100);
  % Tính y = sin(x) và vẽ đồ thị màu xanh dương nét liền
---

## Đề bài
Vẽ đồ thị hàm số $y = \sin(x)$ trên đoạn $[0, 2\pi]$ với các yêu cầu:

1. Đường vẽ **màu xanh dương**, **nét liền** (`'b-'`).
2. Bật lưới bằng `grid on`.
3. Đặt đầy đủ nhãn trục ngang (`xlabel`), nhãn trục dọc (`ylabel`) và tiêu đề (`title`).

## Kết quả mong đợi
Một cửa sổ figure chứa 1 đường cong hình sin màu xanh dương nét liền trên $[0, 2\pi]$, có lưới và đủ nhãn trục, tiêu đề.

## Gợi ý 1
Tạo 100 điểm trên $[0, 2\pi]$ bằng `linspace`, tính `y = sin(x)`, rồi gọi `plot` kèm chuỗi định dạng màu và nét.

## Gợi ý 2
Dùng `plot(x, y, 'b-')`, `grid on`, `xlabel`, `ylabel`, `title`.

## Gợi ý 3
```matlab
x = linspace(0, 2*pi, 100);
y = sin(x);
plot(x, y, 'b-');
grid on;
xlabel('x');
ylabel('...');
title('...');
```

## Lời giải
```matlab
x = linspace(0, 2*pi, 100);
y = sin(x);
plot(x, y, 'b-');
grid on;
xlabel('x');
ylabel('sin(x)');
title('Do thi ham y = sin(x)');
```

**Đáp án:** Figure gồm 1 đường màu xanh dương (`'b'`), nét liền (`'-'`), bật lưới (`grid on`), đầy đủ `xlabel`, `ylabel`, `title`.

- Dòng 1–2: sinh lưới 100 điểm đều trên $[0, 2\pi]$ và tính tung độ `y`.
- Dòng 3: `'b-'` quy định màu xanh dương (`b`) và nét liền (`-`).
- Dòng 4–7: bật lưới và bổ sung đầy đủ nhãn trục, tiêu đề theo chuẩn trình bày bài thi.

**Lỗi hay gặp:**
- Quên một trong các lệnh `xlabel`, `ylabel`, `title` hoặc `grid on`.
- Truyền sai chuỗi định dạng nét vẽ (ví dụ `'b--'` là nét đứt thay vì nét liền `'b-'`).
