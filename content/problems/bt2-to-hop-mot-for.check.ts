import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.fn('tohop_for', [[5, 2], [10, 3], [7, 0], [8, 8], [12, 5], [15, 4]], { weight: 7, label: 'Hàm tohop_for đúng trên các bộ kiểm thử' }),
  check.ast.uses('for', { weight: 3, label: 'Dùng vòng lặp for' }),
  check.ast.notCalls(['nchoosek', 'factorial', 'prod'], { weight: 0, verdict: 'requirement', label: 'Không dùng nchoosek, factorial hoặc prod' }),
]);
