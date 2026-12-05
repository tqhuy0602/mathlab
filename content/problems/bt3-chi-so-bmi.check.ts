import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.input([['50', '1.75'], ['65', '1.7'], ['80', '1.7'], ['100', '1.7'], ['130', '1.7']], ['BMI', 'loai'], { weight: 8, tol: 1e-6, label: 'Đúng BMI và phân loại ở cả 5 mức' }),
  check.ast.uses('if', { weight: 2, label: 'Dùng rẽ nhánh if-elseif' }),
]);
