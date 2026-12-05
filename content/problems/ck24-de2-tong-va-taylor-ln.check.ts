import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.value('S', { weight: 4, label: 'Tổng S = 21440' }),
  check.value('n', { weight: 4, label: 'Giá trị n nhỏ nhất xấp xỉ ln(1.1)' }),
  check.ast.uses(['for', 'while'], { weight: 2, label: 'Dùng for và while' }),
]);
