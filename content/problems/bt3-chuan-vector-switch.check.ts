import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.input([['[3 -4 0]', '1'], ['[3 -4 0]', '2'], ['[3 -4 0]', 'Inf'], ['[-2 5 -1 2]', '1'], ['[-2 5 -1 2]', 'Inf']], ['chuan'], { weight: 7, tol: 1e-6, label: 'Đúng chuẩn 1, 2 và vô cùng' }),
  check.ast.uses('switch', { weight: 3, label: 'Dùng cấu trúc switch-case' }),
  check.ast.notCalls(['norm'], { weight: 0, verdict: 'requirement', label: 'Không gọi hàm norm' }),
]);
