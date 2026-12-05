import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.value('S1', { weight: 2, label: 'Tổng S1', tol: 1e-6 }),
  check.value('S2', { weight: 2, label: 'Tổng S2', tol: 1e-6 }),
  check.value('S3', { weight: 2, label: 'Tổng S3', tol: 1e-2 }),
  check.value('S4', { weight: 2, label: 'Tổng S4', tol: 1e-1 }),
  check.ast.uses('for', { weight: 2, label: 'Dùng vòng lặp for' }),
]);
