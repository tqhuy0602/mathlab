import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.fn('dsc', [[[1, 2, 2, 2, 3, 1]], [[5, 5, 5]], [[1, 2, 3]], [[4]], [[]]], { weight: 10, label: 'Hàm dsc đúng trên mọi vector kể cả rỗng' }),
]);
