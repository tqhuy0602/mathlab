import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.matrix('F', { weight: 5, label: 'Vector 15 số Fibonacci đầu tiên F' }),
  check.value('S_le', { weight: 3, label: 'Tổng các số Fibonacci lẻ S_le' }),
  check.ast.uses(['for', 'if'], { weight: 2, label: 'Dùng vòng lặp for và lệnh if' }),
]);
