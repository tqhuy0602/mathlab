import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.symbolic('T2', { weight: 2, points: 10, label: 'Đa thức Chebyshev T2' }),
  check.symbolic('T3', { weight: 2, points: 10, label: 'Đa thức Chebyshev T3' }),
  check.symbolic('T4', { weight: 2, points: 10, label: 'Đa thức Chebyshev T4' }),
  check.symbolic('T5', { weight: 2, points: 10, label: 'Đa thức Chebyshev T5' }),
  check.ast.calls(['ChebT', 'syms'], { weight: 2, label: 'Dùng syms và gọi ChebT' }),
]);
