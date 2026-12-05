import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.symbolic('P_exp', { weight: 4, points: 10, label: 'Đa thức Taylor bậc 4 của exp(x)' }),
  check.symbolic('P_sin', { weight: 4, points: 10, label: 'Đa thức Taylor bậc 5 của sin(x)' }),
  check.ast.calls(['diff', 'subs', 'DaThuc_Taylor'], { weight: 2, label: 'Dùng diff, subs và gọi DaThuc_Taylor' }),
]);
