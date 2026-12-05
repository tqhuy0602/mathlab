import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.input([['1'], ['2'], ['17'], ['21'], ['97']], ['la_nt'], { weight: 7, label: 'Kiểm tra đúng tính nguyên tố trên các bộ test' }),
  check.ast.uses('for', { weight: 3, label: 'Dùng vòng lặp for' }),
  check.ast.notCalls(['isprime', 'primes'], { weight: 0, verdict: 'requirement', label: 'Không dùng isprime hoặc primes' }),
]);
