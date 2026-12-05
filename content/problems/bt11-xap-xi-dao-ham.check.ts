import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.value('d1', { weight: 4, tol: 1e-6, label: 'Xấp xỉ đạo hàm cấp 1 d1' }),
  check.value('d2', { weight: 4, tol: 1e-6, label: 'Xấp xỉ đạo hàm cấp 2 d2' }),
  check.ast.calls(['Xapxi_daoham'], { weight: 2, label: 'Gọi hàm Xapxi_daoham' }),
]);
