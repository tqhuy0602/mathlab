import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.value('S', { weight: 5, label: 'Giá trị xấp xỉ S của hằng số e', tol: 1e-8 }),
  check.value('n', { weight: 2, label: 'Số bước lặp n' }),
  check.ast.uses('while', { weight: 3, label: 'Dùng vòng lặp while' }),
  check.ast.notCalls(['exp', 'factorial'], {
    weight: 0,
    verdict: 'requirement',
    label: 'Không dùng exp hoặc factorial',
  }),
]);
