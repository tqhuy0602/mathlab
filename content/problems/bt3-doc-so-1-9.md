---
slug: bt3-doc-so-1-9
number: 46
title: "Đọc số nguyên từ 1 đến 9 bằng switch-case"
topic: basic
level: 1
source: "BT2_1.pdf · Bài 1"
tags: [switch, input, string]
starter: |
  n = input('Nhap so nguyen n: ');
  kq = '';
---

## Đề bài
Nhập vào một số `n` bằng `input`. Dùng cấu trúc `switch ... case ... otherwise ... end` để gán cách đọc tiếng Việt không dấu vào biến chuỗi `kq`:

- `1..9` tương ứng: `'Mot'`, `'Hai'`, `'Ba'`, `'Bon'`, `'Nam'`, `'Sau'`, `'Bay'`, `'Tam'`, `'Chin'`.
- Các giá trị khác: `'Khong doc duoc'`.

## Kết quả mong đợi
`n = 3 → kq = 'Ba'`, `n = 9 → kq = 'Chin'`, `n = 12 → kq = 'Khong doc duoc'`.

## Gợi ý 1
Cấu trúc `switch n` kiểm tra từng nhánh `case 1`, `case 2`, ..., `case 9`, và nhánh mặc định `otherwise`.

## Gợi ý 2
MATLAB không cần `break` trong `switch-case`.

## Gợi ý 3
```matlab
n = input('Nhap so nguyen n: ');
switch n
    case 1
        kq = 'Mot';
    ...
    otherwise
        kq = 'Khong doc duoc';
end
```

## Lời giải
```matlab
n = input('Nhap so nguyen n: ');
switch n
    case 1
        kq = 'Mot';
    case 2
        kq = 'Hai';
    case 3
        kq = 'Ba';
    case 4
        kq = 'Bon';
    case 5
        kq = 'Nam';
    case 6
        kq = 'Sau';
    case 7
        kq = 'Bay';
    case 8
        kq = 'Tam';
    case 9
        kq = 'Chin';
    otherwise
        kq = 'Khong doc duoc';
end
```

**Đáp án mẫu:** `1 → 'Mot'`, `5 → 'Nam'`, `9 → 'Chin'`, `0 → 'Khong doc duoc'`, `12 → 'Khong doc duoc'`.

- Nhánh `otherwise` bắt mọi giá trị ngoài `1..9` (kể cả số âm, số 0 hay số thực).
