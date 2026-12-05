import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.symbolic('df1', { weight: 1, points: 10, label: 'Đạo hàm bậc 1 của f' }),
  check.symbolic('df2', { weight: 1, points: 10, label: 'Đạo hàm bậc 2 của f' }),
  check.symbolic('df3', { weight: 1, points: 10, label: 'Đạo hàm bậc 3 của f' }),
  check.symbolic('dg1', { weight: 2, points: 10, label: 'Đạo hàm bậc 1 của g' }),
  check.symbolic('dg2', { weight: 2, points: 10, label: 'Đạo hàm bậc 2 của g' }),
  check.symbolic('dg3', { weight: 2, points: 10, label: 'Đạo hàm bậc 3 của g' }),
  check.ast.calls(['syms', 'diff'], { weight: 1, label: 'Dùng syms và diff' }),
]);
