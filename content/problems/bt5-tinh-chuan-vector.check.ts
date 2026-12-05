import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.fn('TinhChuan_Vector', [[[3, -4, 0], 1], [[3, -4, 0], 2], [[3, -4, 0], 0], [[-2, 5, -1, 2], 1], [[-2, 5, -1, 2], 0]], { weight: 8, tol: 1e-6, label: 'Hàm TinhChuan_Vector đúng 3 loại chuẩn' }),
  check.ast.uses('switch', { weight: 2, label: 'Dùng cấu trúc switch' }),
  check.ast.notCalls(['norm'], { weight: 0, verdict: 'requirement', label: 'Không gọi hàm norm' }),
]);
