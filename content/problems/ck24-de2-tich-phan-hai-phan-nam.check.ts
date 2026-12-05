import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.value('I12', { weight: 8, tol: 1e-6, label: 'Giá trị tích phân xấp xỉ I12' }),
  check.ast.calls(['Xapxi_tichphan_haiphannam'], { weight: 2, label: 'Gọi hàm Xapxi_tichphan_haiphannam' }),
]);
