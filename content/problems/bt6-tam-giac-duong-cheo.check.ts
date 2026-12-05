import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.fn('tach_tam_giac', [[[[1, 2, 3], [5, 6, 9], [10, 11, 15]]], [[[4, -1], [2, 7]]], [[[5]]]], { weight: 8, nargout: 3, label: 'Hàm tach_tam_giac đúng trên các ma trận vuông' }),
  check.ast.uses('for', { weight: 2, label: 'Dùng vòng lặp for' }),
]);
