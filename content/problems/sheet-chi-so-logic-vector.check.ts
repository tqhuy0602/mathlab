import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.matrix('x1', { weight: 2, label: 'Vector x1 (dương -> 0)' }),
  check.matrix('x2', { weight: 2, label: 'Vector x2 (bội 3 -> 3)' }),
  check.matrix('x3', { weight: 2, label: 'Vector x3 (chẵn * 5)' }),
  check.matrix('y', { weight: 2, label: 'Vector y (các phần tử > 10)' }),
  check.matrix('x4', { weight: 2, label: 'Vector x4 (< mean -> 0)' }),
]);
