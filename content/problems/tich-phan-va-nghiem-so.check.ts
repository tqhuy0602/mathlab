import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.value('I', { weight: 4, label: 'Giá trị tích phân I', tol: 1e-6 }),
  check.value('x0', { weight: 4, label: 'Nghiệm x0 của cos(x) - x = 0', tol: 1e-6 }),
  check.ast.calls(['integral', 'fzero'], { weight: 2, label: 'Dùng integral và fzero' }),
]);
