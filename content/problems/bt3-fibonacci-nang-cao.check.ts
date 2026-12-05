import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.value('S10', { weight: 3, label: 'Tổng 10 số Fibonacci đầu tiên S10' }),
  check.value('n_max', { weight: 3, label: 'Chỉ số n_max thỏa F(n) < 1000 <= F(n+1)' }),
  check.value('S50', { weight: 4, label: 'Tổng các số chia hết cho 2 hoặc 5 trong 50 số đầu', tol: 1 }),
]);
