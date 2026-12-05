import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.value('I6', { weight: 4, tol: 1e-6, label: 'Giá trị xấp xỉ I6 với n = 6' }),
  check.value('n_min', { weight: 4, label: 'Số khoảng chia nhỏ nhất n_min để |In - 4| < 1e-2' }),
  check.ast.calls(['Xapxi_tichphan_motphanba'], { weight: 2, label: 'Gọi hàm Xapxi_tichphan_motphanba' }),
]);
