import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.fn('HamTinh_Tong_Matran', [[[[2, 1, 2], [3, 1, 3]], 1], [[[2, 1, 2], [3, 1, 3]], 2], [[[1, 2], [3, 4], [5, 6]], 1], [[[1, 2], [3, 4], [5, 6]], 2]], { weight: 8, label: 'Hàm HamTinh_Tong_Matran đúng cả n = 1 và n = 2' }),
  check.ast.uses('for', { weight: 2, label: 'Dùng vòng lặp for' }),
  check.ast.notCalls(['sum'], { weight: 0, verdict: 'requirement', label: 'Không gọi hàm sum' }),
]);
