import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.matrix('nghiem', { weight: 3, label: 'Nghiệm phương trình bậc hai', tol: 1e-6 }),
  check.value('k', { weight: 2, label: 'Hệ số góc tiếp tuyến k' }),
  check.symbolic('tt', { weight: 3, points: 10, label: 'Phương trình tiếp tuyến tt' }),
  check.ast.calls(['syms', 'solve', 'diff'], {
    weight: 2,
    label: 'Dùng syms, solve và diff',
  }),
]);
