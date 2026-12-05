import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.value('S1', { weight: 4, label: 'Tổng đan xen lẻ S1', tol: 1 }),
  check.value('S2', { weight: 4, label: 'Tổng đan xen chẵn S2', tol: 1 }),
  check.ast.uses(['for', 'if'], { weight: 2, label: 'Dùng for và if' }),
]);
