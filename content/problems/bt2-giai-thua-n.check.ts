import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.input([['0'], ['1'], ['5'], ['8']], ['P'], { weight: 7, label: 'Tính đúng P = n! với nhiều giá trị n' }),
  check.ast.uses('for', { weight: 3, label: 'Dùng vòng lặp for', tags: ['missing-for'] }),
  check.ast.notCalls(['factorial', 'prod'], { weight: 0, verdict: 'requirement', label: 'Không dùng factorial hoặc prod' }),
]);
