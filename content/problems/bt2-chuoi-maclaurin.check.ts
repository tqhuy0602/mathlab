import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.value('n_exp', { weight: 3, label: 'Bậc n_exp cho exp(1)' }),
  check.value('n_sin', { weight: 3, label: 'Chỉ số n_sin cho sin(1)' }),
  check.value('n_cos', { weight: 2, label: 'Chỉ số n_cos cho cos(1)' }),
  check.ast.uses('while', { weight: 2, label: 'Dùng vòng lặp while' }),
]);
