import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.input([['1'], ['6'], ['7'], ['15'], ['25']], ['buoc'], { weight: 7, label: 'Đếm đúng số bước với nhiều giá trị n' }),
  check.ast.uses(['while', 'if'], { weight: 3, label: 'Dùng while và if' }),
]);
