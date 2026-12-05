import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.input([['12', '18'], ['7', '13'], ['24', '36'], ['100', '75']], ['u', 'v'], { weight: 7, label: 'Tính đúng ƯCLN (u) và BCNN (v)' }),
  check.ast.uses('while', { weight: 3, label: 'Dùng vòng lặp while' }),
  check.ast.notCalls(['gcd', 'lcm'], { weight: 0, verdict: 'requirement', label: 'Không dùng gcd hoặc lcm' }),
]);
