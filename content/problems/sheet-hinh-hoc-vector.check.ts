import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.matrix('u_unit', { weight: 3, tol: 1e-6, label: 'Vector đơn vị u_unit' }),
  check.value('goc', { weight: 3, tol: 1e-5, label: 'Góc giữa u và v (độ)' }),
  check.matrix('proj', { weight: 4, tol: 1e-6, label: 'Hình chiếu trực giao proj' }),
]);
