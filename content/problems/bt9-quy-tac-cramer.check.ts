import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.fn('He_PT', [[[[4, -2], [3, -5]], [[10], [11]]], [[[3, 3, 4], [1, 1, 4], [2, -5, 4]], [[2], [-2], [3]]], [[[1, 3, 3, -2], [2, -1, -2, -3], [3, 2, -1, 2], [2, -3, 2, 1]], [[6], [4], [4], [-8]]], [[[1, 2], [2, 4]], [[3], [6]]]], { weight: 7, tol: 1e-6, label: 'Hàm He_PT đúng cho hệ 2x2, 3x3, 4x4 và hệ suy biến' }),
  check.ast.calls(['det'], { weight: 2, label: 'Dùng hàm det theo quy tắc Cramer' }),
  check.ast.uses('for', { weight: 1, label: 'Dùng vòng lặp for' }),
]);
