import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.fn('Taovector', [[2, 5], [5, 1], [-2, 2], [3, 3], [0, -3]], { weight: 10, label: 'Hàm Taovector đúng cho mọi cặp (a, b)' }),
]);
