import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.value('I1', { weight: 4, tol: 1e-5, label: 'Tích phân hình thang I1' }),
  check.value('I2', { weight: 4, tol: 1e-5, label: 'Tích phân hình thang I2' }),
  check.ast.calls(['Xapxi_tichphan'], { weight: 2, label: 'Gọi hàm Xapxi_tichphan' }),
  check.ast.notCalls(['trapz', 'integral'], { weight: 0, verdict: 'requirement', label: 'Không dùng trapz hoặc integral' }),
]);
