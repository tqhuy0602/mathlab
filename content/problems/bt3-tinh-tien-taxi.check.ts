import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.input([['1'], ['4'], ['10'], ['120'], ['130']], ['tien'], { weight: 8, label: 'Tính đúng cước taxi trên mọi bậc giá' }),
  check.ast.uses('if', { weight: 2, label: 'Dùng cấu trúc rẽ nhánh if' }),
]);
