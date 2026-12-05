import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.value('buoc', { weight: 4, label: 'Số bước lặp buoc' }),
  check.value('r', { weight: 3, label: 'Giá trị r cuối cùng > 0.95' }),
  check.ast.uses('while', { weight: 2, label: 'Dùng vòng lặp while' }),
  check.ast.calls(['rand'], { weight: 1, label: 'Gọi hàm rand' }),
]);
