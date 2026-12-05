import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.figure({ figures: 1, subplots: 4, lines: 4, colors: ['r', 'b', 'g', 'k'], lineStyles: ['-', '-', '--', '-.'], xlabel: true, ylabel: true, title: true, grid: true }, { weight: 7, label: '4 ô subplot 2x2 đúng màu sắc, kiểu nét và nhãn' }),
  check.ast.calls(['subplot', 'exp', 'log', 'sin', 'cos'], { weight: 3, label: 'Dùng subplot cùng 4 hàm sơ cấp' }),
]);
