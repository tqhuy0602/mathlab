import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.value('A1', { weight: 2, tol: 1e-6, label: 'Diện tích A1 = 4/3' }),
  check.value('A2', { weight: 2, tol: 1e-6, label: 'Diện tích A2 = 4/3' }),
  check.value('A3', { weight: 2, tol: 1e-6, label: 'Diện tích A3 = 18' }),
  check.value('A4', { weight: 2, tol: 1e-6, label: 'Diện tích A4 = 4.5' }),
  check.ast.calls(['integral'], { weight: 2, label: 'Dùng hàm integral' }),
]);
