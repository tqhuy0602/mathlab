import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.matrix('v', { weight: 8, tol: 1e-9, label: 'Vector cột v kích thước 15x1' }),
  check.ast.calls(['linspace'], { weight: 2, label: 'Dùng hàm linspace' }),
]);
