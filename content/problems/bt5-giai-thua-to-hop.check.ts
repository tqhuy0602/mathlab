import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.fn('Giai_thua', [[0], [1], [5], [7]], { weight: 4, label: 'Hàm Giai_thua(n)' }),
  check.fn('To_Hop', [[5, 2], [8, 3], [6, 0], [10, 4]], { weight: 4, label: 'Hàm To_Hop(n, k)' }),
  check.ast.uses('for', { weight: 2, label: 'Dùng vòng lặp for' }),
  check.ast.notCalls(['factorial', 'nchoosek'], { weight: 0, verdict: 'requirement', label: 'Không dùng factorial hoặc nchoosek' }),
]);
