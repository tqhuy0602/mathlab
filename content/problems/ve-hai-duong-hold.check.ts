import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.figure(
    {
      figures: 1,
      lines: 2,
      colors: ['r', 'b'],
      lineStyles: ['-', '--'],
      xlabel: true,
      ylabel: true,
      title: true,
      legend: true,
      grid: true,
    },
    { weight: 7, label: '2 đường màu đỏ nét liền và xanh nét đứt, đủ nhãn và chú giải' },
  ),
  check.ast.calls(['hold', 'legend'], {
    weight: 3,
    label: 'Dùng hold on và legend',
  }),
]);
