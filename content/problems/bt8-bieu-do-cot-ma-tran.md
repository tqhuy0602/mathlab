---
slug: bt8-bieu-do-cot-ma-tran
number: 92
title: "Vẽ biểu đồ cột nhóm biểu diễn ma trận 3x3"
topic: plot2d
level: 1
source: "BT_8.pdf · Bài 1"
tags: [bar, matrix, legend]
starter: |
  A = [5 2 1; 8 7 3; 9 8 6];
  % Vẽ biểu đồ cột nhóm biểu diễn ma trận A kèm nhãn và chú giải
---

## Đề bài
Cho ma trận:

$$A = \begin{pmatrix} 5 & 2 & 1 \\ 8 & 7 & 3 \\ 9 & 8 & 6 \end{pmatrix}$$

Vẽ biểu đồ cột nhóm biểu diễn ma trận `A` bằng lệnh `bar(A)`, bật lưới `grid on`, gắn đầy đủ `xlabel`, `ylabel`, `title` và chú giải 3 cột bằng `legend`.

## Kết quả mong đợi
1 figure hiển thị biểu đồ cột nhóm từ ma trận `A` có đủ nhãn, lưới và chú giải.

## Gợi ý 1
Lệnh `bar(A)` tự động vẽ mỗi hàng là một nhóm gồm 3 cột ứng với 3 cột của `A`.

## Gợi ý 2
Thêm `legend('Cot 1', 'Cot 2', 'Cot 3')` để giải thích màu của từng cột.

## Gợi ý 3
```matlab
A = [5 2 1; 8 7 3; 9 8 6];
bar(A);
grid on; xlabel('Nhom'); ylabel('Gia tri'); title('Bieu do cot ma tran A'); legend('Cot 1', 'Cot 2', 'Cot 3');
```

## Lời giải
```matlab
A = [5 2 1; 8 7 3; 9 8 6];
bar(A);
grid on;
xlabel('Nhom');
ylabel('Gia tri');
title('Bieu do cot ma tran A');
legend('Cot 1', 'Cot 2', 'Cot 3');
```

**Đáp án:** `bar(A)` tạo 3 nhóm cột theo 3 hàng của `A`, kèm chú giải 3 chuỗi dữ liệu.
