import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.fn('ucln', [[12, 18], [7, 13], [100, 75], [81, 27], [17, 17]], { weight: 7, randomCases: 10 }),
  check.ast.uses('while', { weight: 3 }),
  check.ast.notCalls(['gcd'], { weight: 0, verdict: 'requirement' }),
]);
