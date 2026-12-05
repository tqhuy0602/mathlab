import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.matrix('A', { weight: 3, label: 'Ma trận A sau biến đổi sơ cấp dòng' }),
  check.matrix('R', { weight: 3, tol: 1e-6, label: 'Dạng bậc thang rút gọn R = rref(B)' }),
  check.value('r', { weight: 2, label: 'Hạng của ma trận B' }),
  check.ast.calls(['rref', 'rank'], { weight: 2, label: 'Dùng rref và rank' }),
]);
