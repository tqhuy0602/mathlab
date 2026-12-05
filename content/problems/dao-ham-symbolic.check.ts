import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.symbolic('df1', { weight: 4, points: 10, label: 'Đạo hàm bậc 1 df1' }),
  check.symbolic('df2', { weight: 3, points: 10, label: 'Đạo hàm bậc 2 df2' }),
  check.value('g0', { weight: 1, label: 'Giá trị đạo hàm tại x = 0 (g0)' }),
  check.ast.calls(['syms', 'diff'], { weight: 2, label: 'Dùng syms và diff' }),
]);
