import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.value('n', { weight: 4, label: 'Giá trị n lớn nhất' }),
  check.value('S', { weight: 3, label: 'Tổng S tương ứng' }),
  check.ast.uses('while', { weight: 3, label: 'Dùng vòng lặp while' }),
]);
