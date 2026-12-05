import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.value('dtb', { weight: 3, label: 'Điểm trung bình chung dtb' }),
  check.figure(
    {
      figures: 1,
      subplots: 1,
      xlabel: true,
      ylabel: true,
      title: true,
      grid: true,
    },
    { weight: 5, label: 'Biểu đồ có đủ nhãn trục, tiêu đề và lưới' },
  ),
  check.ast.calls(['bar'], { weight: 2, label: 'Dùng lệnh bar' }),
]);
