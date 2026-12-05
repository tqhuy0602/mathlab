import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.matrix('A1', { weight: 3, label: 'Mảng A1 đã xóa các phần tử bằng 2' }),
  check.matrix('A2', { weight: 3, label: 'Mảng A2 đã xóa các bội của 2 và 3' }),
  check.matrix('A3', { weight: 4, label: 'Mảng A3 đã xóa các số nguyên tố' }),
]);
