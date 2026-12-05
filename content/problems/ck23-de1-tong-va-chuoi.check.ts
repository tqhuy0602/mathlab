import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.value('S', { weight: 4, label: 'Tổng S = 5185' }),
  check.value('n', { weight: 4, label: 'Giá trị n lớn nhất dưới ngưỡng 2.245' }),
  check.ast.uses(['for', 'while'], { weight: 2, label: 'Dùng for và while' }),
]);
