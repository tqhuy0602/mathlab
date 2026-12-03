import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.value('S', { weight: 7 }),
  check.ast.uses('for', { weight: 3, tags: ['missing-for'] }),
  check.ast.notCalls(['sum'], { weight: 0, verdict: 'requirement' }),
]);
