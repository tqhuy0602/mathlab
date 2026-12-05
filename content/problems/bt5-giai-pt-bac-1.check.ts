import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.fn('Giai_PT_Bac_1', [[2, -6], [-4, 2], [5, 0], [0, 5], [0, 0]], { weight: 8, nargout: 2, tol: 1e-9, label: 'Hàm Giai_PT_Bac_1 đúng mọi trường hợp' }),
  check.ast.uses('if', { weight: 2, label: 'Dùng lệnh if-elseif-else' }),
]);
