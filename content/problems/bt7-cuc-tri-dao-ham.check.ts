import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.figure({ figures: 1, lines: 3, colors: ['b', 'r', 'g'], lineStyles: ['-', '--', '-.'], xlabel: true, ylabel: true, title: true, legend: true, grid: true }, { weight: 7, label: '3 đường đúng màu sắc, kiểu nét, chú giải và lưới' }),
  check.ast.calls(['hold', 'legend'], { weight: 3, label: 'Dùng hold on và legend' }),
]);
