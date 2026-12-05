import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.fn('Can_bac_hai', [[2, 1e-6], [9, 1e-8], [0.25, 1e-6], [0, 1e-6], [-5, 1e-6]], { weight: 7, tol: 1e-5, label: 'Hàm Can_bac_hai đúng cả biên âm và 0' }),
  check.ast.uses('while', { weight: 3, label: 'Dùng vòng lặp while' }),
  check.ast.notCalls(['sqrt'], { weight: 0, verdict: 'requirement', label: 'Không gọi hàm sqrt' }),
]);
