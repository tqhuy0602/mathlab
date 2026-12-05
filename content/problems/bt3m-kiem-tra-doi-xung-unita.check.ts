import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.fn('kiem_tra_mt', [[[[0, 1], [1, 0]]], [[[0, -1], [1, 0]]], [[[2, 1], [1, 3]]], [[[1, 2], [3, 4]]], [[[1, 2, 3], [4, 5, 6]]]], { weight: 8, nargout: 2, label: 'Hàm kiem_tra_mt đúng trên nhiều loại ma trận' }),
  check.ast.uses('for', { weight: 2, label: 'Dùng vòng lặp for kiểm tra đối xứng' }),
]);
