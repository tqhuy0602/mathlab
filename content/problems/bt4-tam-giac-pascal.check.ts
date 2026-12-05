import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.fn('tam_giac_pascal', [[1], [2], [4], [6], [8]], { weight: 8, label: 'Hàm tam_giac_pascal đúng với nhiều bậc n' }),
  check.ast.uses('for', { weight: 2, label: 'Dùng vòng lặp for' }),
]);
