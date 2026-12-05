import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.matrix('A', { weight: 2, label: 'Ma trận A đúng giá trị' }),
  check.matrix('B', { weight: 3, label: 'Ma trận con B (2 hàng đầu, 2 cột cuối)' }),
  check.matrix('At', { weight: 2, label: 'Ma trận chuyển vị At' }),
  check.value('d', { weight: 3, label: 'Định thức d = det(A)' }),
]);
