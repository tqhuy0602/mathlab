import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.input([['1'], ['4'], ['10'], ['25']], ['S'], { weight: 7, tol: 1e-6, label: 'Tính đúng tổng điều hòa với nhiều n' }),
  check.ast.uses('while', { weight: 3, label: 'Dùng vòng lặp while' }),
]);
