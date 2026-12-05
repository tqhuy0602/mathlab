import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.symbolic('fx', { weight: 1, points: 10, label: 'Đạo hàm riêng fx' }),
  check.symbolic('fxx', { weight: 1, points: 10, label: 'Đạo hàm riêng fxx' }),
  check.symbolic('fxy', { weight: 2, points: 10, label: 'Đạo hàm hỗn hợp fxy' }),
  check.symbolic('fy', { weight: 1, points: 10, label: 'Đạo hàm riêng fy' }),
  check.symbolic('fyy', { weight: 1, points: 10, label: 'Đạo hàm riêng fyy' }),
  check.symbolic('gx', { weight: 1, points: 10, label: 'Đạo hàm riêng gx' }),
  check.symbolic('gy', { weight: 1, points: 10, label: 'Đạo hàm riêng gy' }),
  check.ast.calls(['syms', 'diff'], { weight: 2, label: 'Dùng syms và diff' }),
]);
