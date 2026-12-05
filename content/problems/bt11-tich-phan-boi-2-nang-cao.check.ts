import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.value('I1', { weight: 3, tol: 1e-5, label: 'Tích phân bội hai I1' }),
  check.value('I2', { weight: 2, tol: 1e-5, label: 'Tích phân bội hai I2' }),
  check.value('I3', { weight: 3, tol: 1e-5, label: 'Tích phân bội hai cận biến I3' }),
  check.ast.calls(['integral2'], { weight: 2, label: 'Dùng hàm integral2' }),
]);
