import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.matrix('M_sorted', { weight: 8, label: 'Ma trận M_sorted sau khi hoán vị hàng' }),
  check.ast.calls(['sort'], { weight: 2, label: 'Dùng hàm sort' }),
]);
