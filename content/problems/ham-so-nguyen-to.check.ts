import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.fn('liet_ke_nt', [[1], [2], [10], [20], [30], [50]], {
    weight: 7,
    randomCases: 8,
    label: 'Hàm liet_ke_nt đúng trên các bộ kiểm thử',
  }),
  check.ast.uses('for', { weight: 3, label: 'Dùng vòng lặp for' }),
  check.ast.notCalls(['primes', 'isprime'], {
    weight: 0,
    verdict: 'requirement',
    label: 'Không dùng primes hoặc isprime',
  }),
]);
