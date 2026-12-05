import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.matrix('R1', { weight: 2, tol: 1e-6, label: 'Ma trận rref hệ 1 (R1)' }),
  check.matrix('X1', { weight: 3, tol: 1e-6, label: 'Nghiệm hệ 1 (X1)' }),
  check.matrix('R2', { weight: 1, tol: 1e-6, label: 'Ma trận rref hệ 2 (R2)' }),
  check.matrix('X2', { weight: 2, tol: 1e-6, label: 'Nghiệm hệ 2 (X2)' }),
  check.ast.calls(['rref'], { weight: 2, label: 'Dùng lệnh rref' }),
]);
