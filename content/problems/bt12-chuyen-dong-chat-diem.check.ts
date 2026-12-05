import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.symbolic('v', { weight: 3, points: 10, label: 'Biểu thức vận tốc v(t)' }),
  check.symbolic('a', { weight: 2, points: 10, label: 'Biểu thức gia tốc a(t)' }),
  check.value('a2', { weight: 2, label: 'Gia tốc lúc t = 2 (a2 = 12)' }),
  check.value('a_v0', { weight: 2, label: 'Gia tốc lúc v = 0 với t > 0 (a_v0 = 6)' }),
  check.ast.calls(['syms', 'diff', 'solve'], { weight: 1, label: 'Dùng syms, diff và solve' }),
]);
