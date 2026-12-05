import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.symbolic('f_exp', { weight: 5, points: 10, label: 'Biểu thức khai triển f_exp' }),
  check.value('val', { weight: 3, label: 'Giá trị số val tại x = 3' }),
  check.ast.calls(['syms', 'expand', 'subs'], {
    weight: 2,
    label: 'Dùng syms, expand và subs',
  }),
]);
