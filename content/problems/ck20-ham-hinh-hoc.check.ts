import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.fn('Dientich', [[1], [3], [5]], { weight: 3, tol: 1e-6, label: 'Hàm Dientich(r)' }),
  check.fn('Thetich', [[1, 2], [3, 5], [2.5, 4]], { weight: 3, tol: 1e-6, label: 'Hàm Thetich(r, h)' }),
  check.fn('Hinhchunhat', [[4, 6, 1], [4, 6, 2], [3.5, 2, 1], [3.5, 2, 2]], { weight: 4, tol: 1e-6, label: 'Hàm Hinhchunhat(a, b, n)' }),
]);
