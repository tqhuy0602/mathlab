import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.value('I', { weight: 6, tol: 1e-6, label: 'Giá trị tích phân bội 2 xấp xỉ I' }),
  check.ast.uses('for', { weight: 2, label: 'Dùng vòng lặp for' }),
  check.ast.calls(['Tichphanboi2'], { weight: 2, label: 'Gọi hàm Tichphanboi2' }),
  check.ast.notCalls(['integral2', 'integral'], { weight: 0, verdict: 'requirement', label: 'Không dùng integral hoặc integral2' }),
]);
