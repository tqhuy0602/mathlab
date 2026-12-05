import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.fn('sss', [[3, 4, 5], [5, 5, 5], [5, 12, 13], [7, 8, 9]], { weight: 10, nargout: 3, tol: 1e-6, label: 'Hàm sss tính đúng 3 góc (độ)' }),
]);
