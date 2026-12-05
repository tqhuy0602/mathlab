import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.fn('hankel_sum', [[1], [3], [5]], { weight: 5, label: 'Hàm hankel_sum(N)' }),
  check.matrix('b', { weight: 5, label: 'Ma trận b chỉ giữ cực đại mỗi hàng' }),
]);
