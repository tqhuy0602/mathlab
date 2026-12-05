import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.matrix('x_ct', { weight: 3, tol: 1e-6, label: 'Hoành độ cực trị x_ct' }),
  check.matrix('y_ct', { weight: 3, tol: 1e-6, label: 'Tung độ cực trị y_ct' }),
  check.figure({ figures: 1, lines: 2, xlabel: true, ylabel: true, title: true, legend: true, grid: true }, { weight: 2, label: 'Vẽ đường cong và đánh dấu điểm cực trị' }),
  check.ast.calls(['syms', 'diff', 'solve'], { weight: 2, label: 'Dùng syms, diff và solve' }),
]);
