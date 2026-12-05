import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.value('n', { weight: 5, label: 'Số hạng n nhỏ nhất' }),
  check.value('S', { weight: 3, label: 'Giá trị xấp xỉ S của pi', tol: 1e-6 }),
  check.ast.uses('while', { weight: 2, label: 'Dùng vòng lặp while' }),
]);
