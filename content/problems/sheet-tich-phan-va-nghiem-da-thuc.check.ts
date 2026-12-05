import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.value('S', { weight: 3, tol: 1e-5, label: 'Diện tích S giữa x^2 và exp(-x) trên [0, 1]' }),
  check.value('I', { weight: 3, tol: 1e-5, label: 'Tích phân Fresnel I' }),
  check.value('r_max', { weight: 2, tol: 1e-6, label: 'Nghiệm thực lớn nhất r_max = 1' }),
  check.ast.calls(['integral', 'roots'], { weight: 2, label: 'Dùng integral và roots' }),
]);
