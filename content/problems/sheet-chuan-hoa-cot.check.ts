import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.fn('chuan_hoa_cot', [[[[1, 0, 2], [3, 0, 6]]], [[[2, 5], [2, 5], [4, 0]]], [[[0, 0], [0, 0]]]], { weight: 10, tol: 1e-6, label: 'Hàm chuan_hoa_cot đúng cả khi có cột bằng 0' }),
]);
