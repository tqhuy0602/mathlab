import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.fn('det3', [[[[2, 1, 3], [0, 4, -1], [5, 2, 1]]], [[[1, 0, 0], [0, 1, 0], [0, 0, 1]]], [[[1, 2, 3], [4, 5, 6], [7, 8, 9]]], [[[3, -1, 2], [4, 0, 5], [-2, 1, 3]]]], { weight: 10, tol: 1e-9, label: 'Hàm det3 đúng trên các ma trận 3x3' }),
  check.ast.notCalls(['det'], { weight: 0, verdict: 'requirement', label: 'Không gọi hàm det' }),
]);
