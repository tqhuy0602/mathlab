import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.matrix('p', { weight: 4, label: 'Hệ số đa thức bậc 2 p', tol: 1e-6 }),
  check.matrix('yhat', { weight: 3, label: 'Giá trị dự đoán yhat', tol: 1e-6 }),
  check.value('dem', { weight: 1, label: 'Số điểm có sai số nhỏ hơn 0.15' }),
  check.ast.calls(['polyfit', 'polyval'], { weight: 2, label: 'Dùng polyfit và polyval' }),
]);
