import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.input([['2', '2024'], ['2', '1900'], ['2', '2000'], ['4', '2025'], ['12', '2025']], ['ngay'], { weight: 7, label: 'Đúng số ngày cho cả năm nhuận và năm thường' }),
  check.ast.uses('switch', { weight: 3, label: 'Dùng cấu trúc switch-case' }),
]);
