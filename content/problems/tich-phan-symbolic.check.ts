import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.symbolic('F', { weight: 4, points: 10, label: 'Nguyên hàm symbolic F' }),
  check.value('I_num', { weight: 4, label: 'Giá trị tích phân xác định I_num', tol: 1e-6 }),
  check.ast.calls(['syms', 'int'], { weight: 2, label: 'Dùng syms và int' }),
]);
