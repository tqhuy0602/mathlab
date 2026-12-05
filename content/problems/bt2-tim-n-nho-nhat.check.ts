import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.value('n1', { weight: 4, label: 'Giá trị n1 nhỏ nhất' }),
  check.value('n2', { weight: 4, label: 'Giá trị n2 nhỏ nhất' }),
  check.ast.uses('while', { weight: 2, label: 'Dùng vòng lặp while' }),
]);
