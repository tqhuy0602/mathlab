import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.value('P', { weight: 7, label: 'Giá trị P = 10!' }),
  check.ast.uses('for', { weight: 3, label: 'Dùng vòng lặp for', tags: ['missing-for'] }),
  check.ast.notCalls(['factorial', 'prod'], {
    weight: 0,
    verdict: 'requirement',
    label: 'Không dùng factorial hoặc prod',
  }),
]);
