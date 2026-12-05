import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.fn('Tong_Matran', [[[[1, 2], [3, 4]], [[5, 6], [7, 8]]], [[[1, 2, 3], [4, 5, 6]], [[1, 2], [3, 4]]]], { weight: 4, label: 'Hàm Tong_Matran' }),
  check.fn('Tich_Matran', [[[[1, 2, 3], [4, 5, 6]], [[7, 1], [8, 2], [9, 3]]], [[[1, 2], [3, 4]], [[1, 2, 3], [4, 5, 6], [7, 8, 9]]]], { weight: 4, label: 'Hàm Tich_Matran' }),
  check.ast.uses('for', { weight: 2, label: 'Dùng vòng lặp for' }),
]);
