import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.figure(
    {
      figures: 1,
      lines: 1,
      colors: ['b'],
      lineStyles: ['-'],
      xlabel: true,
      ylabel: true,
      title: true,
      grid: true,
    },
    { weight: 7, label: 'Đồ thị màu xanh dương nét liền, đủ nhãn và lưới' },
  ),
  check.ast.calls(['plot', 'xlabel', 'ylabel', 'title', 'grid'], {
    weight: 3,
    label: 'Gọi plot, xlabel, ylabel, title và grid',
  }),
]);
