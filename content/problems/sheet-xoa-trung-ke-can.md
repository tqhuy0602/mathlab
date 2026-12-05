---
slug: sheet-xoa-trung-ke-can
number: 134
title: "Hàm loại bỏ các phần tử trùng liên tiếp trong mảng"
topic: func
level: 2
source: "Sheet · Chương 2 Bài 17"
tags: [function, vector, diff]
starter: |
  d = dsc([1 2 2 2 3 1])
functionFiles:
  dsc.m: |
    function d = dsc(c)
    % Loại bỏ các phần tử trùng kề cận trong vector hàng c
    d = [];
    end
---

## Đề bài
Viết hàm `d = dsc(c)` trong file `dsc.m` nhận vào vector hàng `c` và trả về vector hàng `d` sau khi loại bỏ các phần tử **trùng nhau đứng kế cận** (giữ nguyên các lần xuất hiện không kề nhau, nếu `c` rỗng trả về `[]`).

## Kết quả mong đợi
`dsc([1 2 2 2 3 1]) = [1 2 3 1]`; `dsc([5 5 5]) = 5`.

## Gợi ý 1
Nếu `isempty(c)` thì trả `d = [];`. Ngược lại, phần tử đầu `c(1)` luôn được giữ, và phần tử `c(i)` được giữ khi `c(i) ~= c(i - 1)`.

## Gợi ý 2
Cách viết rất gọn bằng chỉ số logic: `d = c([true, diff(c) ~= 0]);`.

## Gợi ý 3
```matlab
function d = dsc(c)
if isempty(c), d = []; return; end
d = c([true, diff(c) ~= 0]);
end
```

## Lời giải
```matlab
d = dsc([1 2 2 2 3 1])
```
```matlab
% file: dsc.m
function d = dsc(c)
if isempty(c)
    d = [];
    return;
end
d = c([true, diff(c) ~= 0]);
end
```

**Đáp án mẫu:** `[1 2 2 2 3 1] → [1 2 3 1]`, khác với `unique` (vốn xóa luôn số `1` ở cuối).
