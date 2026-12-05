import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.input([['1'], ['2.5'], ['5'], ['10']], ['C', 'S'], {
    weight: 8,
    label: 'Tính đúng C và S với nhiều giá trị bán kính r',
  }),
  check.ast.calls(['input'], { weight: 2, label: 'Dùng lệnh input' }),
]);
