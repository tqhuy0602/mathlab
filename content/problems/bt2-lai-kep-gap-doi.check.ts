import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.input([['100'], ['5000000'], ['1']], ['nam'], { weight: 7, label: 'Tính đúng số năm nam với các mức vốn M' }),
  check.ast.uses('while', { weight: 3, label: 'Dùng vòng lặp while' }),
]);
