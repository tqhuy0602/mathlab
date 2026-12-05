import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.fn('Giai_PT_Bac_2', [[1, -5, 6], [-1, 5, -6], [1, -2, 1], [1, 0, 4], [0, 2, -8], [0, 0, 3]], { weight: 8, nargout: 2, tol: 1e-6, label: 'Hàm Giai_PT_Bac_2 đúng mọi trường hợp' }),
  check.ast.calls(['Giai_PT_Bac_1'], { weight: 2, label: 'Gọi hàm Giai_PT_Bac_1 khi a = 0' }),
]);
