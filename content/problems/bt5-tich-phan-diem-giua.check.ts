import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.value('I1', { weight: 4, tol: 1e-6, label: 'Tích phân xấp xỉ I1 của x^2 trên [0, 1]' }),
  check.value('I2', { weight: 4, tol: 1e-6, label: 'Tích phân xấp xỉ I2 của sin(x) trên [0, pi]' }),
  check.ast.calls(['Tichphan'], { weight: 2, label: 'Gọi hàm Tichphan' }),
  check.ast.notCalls(['integral', 'trapz'], { weight: 0, verdict: 'requirement', label: 'Không dùng integral hoặc trapz' }),
]);
