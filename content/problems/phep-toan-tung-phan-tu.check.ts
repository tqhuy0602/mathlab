import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.matrix('y', { weight: 5, label: 'Vector kết quả y', tol: 1e-6, tags: ['dot-operator'] }),
  check.value('ymax', { weight: 2, label: 'Giá trị lớn nhất ymax', tol: 1e-6 }),
  check.value('tb', { weight: 2, label: 'Giá trị trung bình tb', tol: 1e-6 }),
  check.ast.calls(['linspace'], { weight: 1, label: 'Dùng hàm linspace' }),
]);
