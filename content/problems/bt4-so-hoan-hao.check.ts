import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.matrix('ds', { weight: 7, label: 'Danh sách các số hoàn hảo nhỏ hơn 1000' }),
  check.ast.uses(['for', 'if'], { weight: 3, label: 'Dùng for và if' }),
]);
