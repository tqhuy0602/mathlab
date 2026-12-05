import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.fn('collatz_len', [[1], [2], [10], [15], [27]], { weight: 8, randomCases: 8, label: 'Hàm collatz_len đúng mọi đầu vào' }),
  check.ast.uses('while', { weight: 2, label: 'Dùng vòng lặp while' }),
]);
