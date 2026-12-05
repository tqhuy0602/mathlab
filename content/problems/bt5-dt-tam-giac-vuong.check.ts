import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.fn('DT_TamGiac_Vuong', [[3, 4, 5], [13, 5, 12], [6, 10, 8], [2, 3, 4], [0, 3, 3]], { weight: 8, tol: 1e-6, label: 'Hàm DT_TamGiac_Vuong đúng mọi thứ tự cạnh' }),
  check.ast.uses('if', { weight: 2, label: 'Dùng lệnh if kiểm tra điều kiện vuông' }),
]);
