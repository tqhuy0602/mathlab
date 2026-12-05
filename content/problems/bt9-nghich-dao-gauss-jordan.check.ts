import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.matrix('Ainv', { weight: 6, tol: 1e-6, label: 'Ma trận nghịch đảo Ainv' }),
  check.value('err', { weight: 2, tol: 1e-8, label: 'Sai số kiểm chứng err' }),
  check.ast.calls(['rref', 'eye'], { weight: 2, label: 'Dùng rref và eye' }),
]);
