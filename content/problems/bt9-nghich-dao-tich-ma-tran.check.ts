import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.matrix('M1', { weight: 2, tol: 1e-6, label: 'Ma trận M1 = inv(A)*inv(B)' }),
  check.matrix('M2', { weight: 2, tol: 1e-6, label: 'Ma trận M2 = inv(A*B)' }),
  check.matrix('M3', { weight: 2, tol: 1e-6, label: 'Ma trận M3 = inv(B*A)' }),
  check.matrix('M4', { weight: 1, tol: 1e-6, label: "Ma trận M4 = inv(A)'" }),
  check.matrix('M5', { weight: 1, tol: 1e-6, label: "Ma trận M5 = inv(A')" }),
  check.value('e1', { weight: 1, tol: 1e-8, label: 'Sai số e1 = norm(M1 - M3)' }),
  check.value('e2', { weight: 1, tol: 1e-8, label: 'Sai số e2 = norm(M4 - M5)' }),
]);
