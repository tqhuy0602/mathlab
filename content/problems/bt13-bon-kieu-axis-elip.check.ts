import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.figure({ figures: 1, subplots: 4, lines: 4, colors: ['r', 'b', 'g', 'k'], lineStyles: ['-', '--', '-.', ':'], xlabel: true, ylabel: true, title: true, legend: true, grid: true }, { weight: 7, label: '4 ô subplot với đúng 4 màu và 4 kiểu nét' }),
  check.ast.calls(['subplot', 'axis', 'legend'], { weight: 3, label: 'Dùng subplot, axis và legend' }),
]);
