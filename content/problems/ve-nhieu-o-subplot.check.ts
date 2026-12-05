import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.figure(
    {
      figures: 1,
      subplots: 2,
      lines: 2,
      colors: ['g', 'r'],
      lineStyles: ['-', '-.'],
      xlabel: true,
      ylabel: true,
      title: true,
      grid: true,
    },
    { weight: 7, label: '2 ô subplot đúng màu sắc, nét vẽ, nhãn và lưới' },
  ),
  check.ast.calls(['subplot'], { weight: 3, label: 'Dùng lệnh subplot' }),
]);
