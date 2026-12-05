import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.surface({ weight: 4, samples: 20, label: 'Mặt yên ngựa z = x^2 - y^2' }),
  check.value('V', { weight: 4, label: 'Giá trị tích phân hai lớp V', tol: 1e-6 }),
  check.ast.calls(['meshgrid', 'mesh', 'integral2'], {
    weight: 2,
    label: 'Dùng meshgrid, mesh và integral2',
  }),
]);
