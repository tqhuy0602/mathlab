import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.value('S', { weight: 7, label: 'Giá trị tổng S', tol: 1e-6 }),
  check.ast.uses('for', { weight: 3, label: 'Dùng vòng lặp for', tags: ['missing-for'] }),
]);
