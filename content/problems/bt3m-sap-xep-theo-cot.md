---
slug: bt3m-sap-xep-theo-cot
number: 72
title: "Hoán vị các hàng ma trận theo cột 2 giảm dần"
topic: matrix
level: 2
source: "BT3_Matran.pdf · TH Bài 1 · BT_12 Bài 5"
tags: [matrix, sort, indexing]
starter: |
  M = [1 2 3; 2 1 5; 4 6 4; 2 3 2];
  % Hoán vị các hàng của M sao cho cột 2 giảm dần, lưu vào M_sorted
  M_sorted = M;
---

## Đề bài
Cho ma trận:

$$M = \begin{pmatrix} 1 & 2 & 3 \\ 2 & 1 & 5 \\ 4 & 6 & 4 \\ 2 & 3 & 2 \end{pmatrix}$$

Hãy hoán vị **nguyên các hàng** của `M` sao cho cột thứ 2 có thứ tự **giảm dần**, lưu kết quả vào ma trận `M_sorted`.

## Kết quả mong đợi
`M_sorted = [4 6 4; 2 3 2; 1 2 3; 2 1 5]`.

## Gợi ý 1
Dùng đầu ra thứ hai của hàm `sort`: `[~, idx] = sort(M(:, 2), 'descend');`.

## Gợi ý 2
Dùng vector chỉ số `idx` để sắp lại các hàng: `M_sorted = M(idx, :);`.

## Gợi ý 3
```matlab
M = [1 2 3; 2 1 5; 4 6 4; 2 3 2];
[~, idx] = sort(M(:, 2), 'descend');
M_sorted = M(idx, :);
```

## Lời giải
```matlab
M = [1 2 3; 2 1 5; 4 6 4; 2 3 2];
[~, idx] = sort(M(:, 2), 'descend');
M_sorted = M(idx, :);
```

**Đáp án:** `M_sorted = [4 6 4; 2 3 2; 1 2 3; 2 1 5]`.

- Cột 2 ban đầu là `[2; 1; 6; 3]`, thứ tự giảm dần ứng với hoán vị hàng `idx = [3; 4; 1; 2]`.

**Lỗi hay gặp:** chỉ sắp riêng cột 2 (`M(:,2) = sort(...)`) mà không hoán vị cả hàng tương ứng.
