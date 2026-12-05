import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.value('S1', { weight: 3, label: 'Tổng cách 1 (S1)' }),
  check.value('S2', { weight: 4, label: 'Tổng cách 2 (S2)' }),
  check.ast.uses(['for', 'if'], { weight: 3, label: 'Dùng vòng lặp for và lệnh if' }),
]);
