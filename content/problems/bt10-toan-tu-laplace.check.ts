import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.symbolic('Lap_f', { weight: 4, points: 10, label: 'Toán tử Laplace của f(x, y)' }),
  check.symbolic('Lap_g', { weight: 4, points: 10, label: 'Toán tử Laplace của g(x, y)' }),
  check.ast.calls(['syms', 'diff'], { weight: 2, label: 'Dùng syms và diff' }),
]);
