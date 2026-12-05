import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.value('S1', { weight: 3, label: 'Tổng đan dấu lập phương S1' }),
  check.value('S2', { weight: 3, label: 'Tổng đan dấu S2' }),
  check.value('n_min', { weight: 3, label: 'Số hạng nhỏ nhất n_min' }),
  check.ast.uses(['for', 'while'], { weight: 1, label: 'Dùng for và while' }),
]);
