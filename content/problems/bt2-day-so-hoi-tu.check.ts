import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.value('n_eps', { weight: 4, label: 'Chỉ số hội tụ đầu tiên n_eps' }),
  check.value('u_eps', { weight: 4, label: 'Giá trị u_eps tương ứng', tol: 1e-6 }),
  check.ast.uses('while', { weight: 2, label: 'Dùng vòng lặp while' }),
]);
