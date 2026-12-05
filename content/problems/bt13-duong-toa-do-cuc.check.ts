import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.figure({ figures: 1, subplots: 2, lines: 2, colors: ['r', 'b'], lineStyles: ['-', '-'], xlabel: true, ylabel: true, title: true, grid: true }, { weight: 7, label: '2 ô subplot vẽ hoa hồng đỏ và cardioid xanh' }),
  check.ast.calls(['subplot', 'plot', 'axis'], { weight: 3, label: 'Dùng subplot, plot và axis equal' }),
]);
