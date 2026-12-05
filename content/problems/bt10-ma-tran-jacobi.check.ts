import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.symbolic('J11', { weight: 1, points: 10, label: 'J11 = du1/dx' }),
  check.symbolic('J12', { weight: 1, points: 10, label: 'J12 = du1/dy' }),
  check.symbolic('J13', { weight: 1, points: 10, label: 'J13 = du1/dz' }),
  check.symbolic('J21', { weight: 1, points: 10, label: 'J21 = du2/dx' }),
  check.symbolic('J22', { weight: 1, points: 10, label: 'J22 = du2/dy' }),
  check.symbolic('J23', { weight: 1, points: 10, label: 'J23 = du2/dz' }),
  check.symbolic('J31', { weight: 1, points: 10, label: 'J31 = du3/dx' }),
  check.symbolic('J32', { weight: 1, points: 10, label: 'J32 = du3/dy' }),
  check.symbolic('J33', { weight: 1, points: 10, label: 'J33 = du3/dz' }),
  check.ast.calls(['syms', 'diff'], { weight: 1, label: 'Dùng syms và diff' }),
]);
