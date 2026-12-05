import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.input([['2'], ['9'], ['25'], ['0.25'], ['100']], ['x'], { weight: 7, tol: 1e-6, label: 'Tính đúng căn bậc hai bằng lặp Newton' }),
  check.ast.uses('while', { weight: 3, label: 'Dùng vòng lặp while' }),
  check.ast.notCalls(['sqrt'], { weight: 0, verdict: 'requirement', label: 'Không gọi hàm sqrt' }),
]);
