import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.matrix('A', { weight: 2, label: 'Ma trận hệ số A' }),
  check.matrix('b', { weight: 1, label: 'Vector cột vế phải b' }),
  check.matrix('x', { weight: 5, label: 'Vector nghiệm x', tol: 1e-8 }),
  check.value('r', { weight: 2, label: 'Chuẩn sai số r = norm(A*x - b)', tol: 1e-8 }),
]);
