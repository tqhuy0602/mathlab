import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.matrix('v1', { weight: 3, tol: 1e-6, label: 'Vector v1' }),
  check.matrix('v2', { weight: 4, tol: 1e-6, label: 'Vector v2' }),
  check.matrix('v3', { weight: 3, tol: 1e-6, label: 'Vector v3' }),
]);
