import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.input([['1'], ['5'], ['9'], ['0'], ['12']], ['kq'], { weight: 7, label: 'Đọc đúng các số 1..9 và ngoại lệ' }),
  check.ast.uses('switch', { weight: 3, label: 'Dùng cấu trúc switch-case' }),
]);
