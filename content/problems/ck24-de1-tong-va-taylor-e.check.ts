import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.value('S', { weight: 4, label: 'Tổng S đan xen mũ 2 và mũ 3' }),
  check.value('n', { weight: 4, label: 'Bậc n nhỏ nhất xấp xỉ e^0.1' }),
  check.ast.uses(['for', 'while'], { weight: 2, label: 'Dùng for và while' }),
]);
