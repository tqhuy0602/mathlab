import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.fn('HamSo_f', [[0.25], [1.05], [4], [[1, 2.25, 4]]], { weight: 3, tol: 1e-6, label: 'Hàm HamSo_f(x)' }),
  check.fn('HamSo_g', [[0], [0.5], [1], [[0, 0.2, 1]]], { weight: 4, tol: 1e-6, label: 'Hàm HamSo_g(x)' }),
  check.fn('HamSo_h', [[0], [1], [4], [[1, 4, 9]]], { weight: 3, tol: 1e-6, label: 'Hàm HamSo_h(x)' }),
]);
