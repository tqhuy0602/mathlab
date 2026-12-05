import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.fn('repel', [[[1, 3, 4], 4], [[5, -2], 3], [[7], 5], [[2, 4, 6], 1]], { weight: 10, label: 'Hàm repel đúng trên các bộ kiểm thử' }),
]);
