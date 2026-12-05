import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.input([['2'], ['7'], ['9'], ['1']], ['bang'], { weight: 7, label: 'Sinh đúng bảng cửu chương 2..9 và rỗng khi ngoài phạm vi' }),
  check.ast.uses('switch', { weight: 3, label: 'Dùng cấu trúc switch-case' }),
]);
