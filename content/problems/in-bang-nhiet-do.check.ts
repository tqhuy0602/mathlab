import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.output({ weight: 7, label: 'Định dạng in trong Command Window' }),
  check.ast.calls(['fprintf'], { weight: 3, label: 'Dùng lệnh fprintf' }),
]);
