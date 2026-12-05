import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.input([['1', 'cm'], ['250', 'km'], ['3.5', 'mm'], ['12', 'dam'], ['50', 'hm'], ['2', 'dm']], ['L1'], { weight: 7, tol: 1e-9, label: 'Đổi đúng tất cả 6 đơn vị chiều dài' }),
  check.ast.uses('switch', { weight: 3, label: 'Dùng cấu trúc switch-case' }),
]);
