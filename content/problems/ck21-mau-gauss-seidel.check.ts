import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.fn('TT_Gauss_Seidel', [[[[4, -1, 0], [-1, 4, -1], [0, -1, 3]], [[15], [10], [10]], [[0], [0], [0]], 1e-6, 50], [[[10, 1, 1], [2, 10, 1], [2, 2, 10]], [[12], [13], [14]], [[0], [0], [0]], 1e-6, 50]], { weight: 8, tol: 1e-5, label: 'Hàm TT_Gauss_Seidel hội tụ đúng nghiệm' }),
  check.ast.uses(['while', 'for'], { weight: 2, label: 'Dùng while và for' }),
]);
