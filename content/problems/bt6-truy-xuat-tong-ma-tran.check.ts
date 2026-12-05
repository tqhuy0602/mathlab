import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.matrix('x', { weight: 1, label: 'Dòng 1 của A (x)' }),
  check.matrix('Y', { weight: 2, label: 'Hai dòng cuối của A (Y)' }),
  check.matrix('S_r', { weight: 2, label: 'Tổng theo dòng S_r' }),
  check.matrix('S_c', { weight: 2, label: 'Tổng theo cột S_c' }),
  check.value('mn', { weight: 1, label: 'Giá trị nhỏ nhất mn' }),
  check.value('mx', { weight: 1, label: 'Giá trị lớn nhất mx' }),
  check.value('S_all', { weight: 1, label: 'Tổng toàn ma trận S_all' }),
]);
