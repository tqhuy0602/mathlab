import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.value('A', { weight: 3, label: 'Giá trị biểu thức A' }),
  check.value('B', { weight: 4, label: 'Giá trị biểu thức B', tol: 1e-6 }),
  check.value('C', { weight: 3, label: 'Giá trị biểu thức C' }),
]);
