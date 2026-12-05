---
slug: ve-bieu-do-cot
number: 19
title: Vẽ biểu đồ cột và tính điểm trung bình
topic: plot2d
level: 2
source: "Đề 2 · 2022–2023"
tags: [bar, mean, plot2d]
starter: |
  mon = 1:5;
  diem = [8.5 7.0 9.0 8.0 7.5];
  % Tính điểm trung bình dtb và vẽ biểu đồ cột bằng bar
  dtb = 0;
---

## Đề bài
Cho số thứ tự 5 môn học `mon = 1:5;` và điểm tương ứng `diem = [8.5 7.0 9.0 8.0 7.5];`.

Hãy viết chương trình MATLAB:
1. Tính điểm trung bình chung của 5 môn và lưu vào biến `dtb`.
2. Vẽ biểu đồ cột biểu diễn điểm 5 môn bằng lệnh `bar(mon, diem)`.
3. Bật lưới `grid on` và gắn đầy đủ `xlabel`, `ylabel`, `title`.

## Kết quả mong đợi
- `dtb = 8`
- 1 figure chứa biểu đồ cột 5 môn học có lưới, nhãn trục và tiêu đề.

## Gợi ý 1
Hàm `mean` tính trung bình cộng của một vector, còn hàm `bar(x, y)` vẽ biểu đồ cột theo hoành độ `x` và chiều cao `y`.

## Gợi ý 2
Dùng `dtb = mean(diem);`, `bar(mon, diem);`, `grid on`, `xlabel`, `ylabel`, `title`.

## Gợi ý 3
```matlab
mon = 1:5;
diem = [8.5 7.0 9.0 8.0 7.5];
dtb = mean(diem);
bar(mon, diem);
grid on;
xlabel('Mon hoc');
ylabel('Diem');
title('...');
```

## Lời giải
```matlab
mon = 1:5;
diem = [8.5 7.0 9.0 8.0 7.5];
dtb = mean(diem);
bar(mon, diem);
grid on;
xlabel('Mon hoc');
ylabel('Diem');
title('Bieu do diem 5 mon hoc');
```

**Đáp án:** `dtb = 8`, kèm biểu đồ cột 5 cột từ `bar(mon, diem)` có đủ nhãn và lưới.

- Dòng 3: tổng 5 điểm bằng `40`, chia cho `5` được `dtb = 8`.
- Dòng 4–8: gọi `bar` để vẽ biểu đồ cột và hoàn thiện trình bày trục, tiêu đề, lưới.

**Lỗi hay gặp:**
- Dùng `plot` thay cho `bar`.
- Quên gán biến `dtb` đúng tên yêu cầu.
