import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.fn('infr', [[[3.25, -2.75, 0, 4.5]], [[-0.5, 10.125]]], { weight: 5, nargout: 2, tol: 1e-9, label: 'Hàm infr(x)' }),
  check.fn('rep', [[[1, 2], [2, 3]], [[5, -1, 7], [1, 0, 4]], [[9], [3]]], { weight: 5, label: 'Hàm rep(b, m)' }),
]);
