import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.value('I1', { weight: 5, tol: 1e-6, label: 'Tích phân Gauss I1 = sqrt(pi)' }),
  check.value('I2', { weight: 3, tol: 1e-6, label: 'Tích phân suy rộng I2 = 1' }),
  check.ast.calls(['integral'], { weight: 2, label: 'Dùng hàm integral' }),
]);
