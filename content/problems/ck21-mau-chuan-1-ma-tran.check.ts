import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.fn('vectornorm', [[[1, -2, 3]], [[-4, -5, 0, 1]]], { weight: 3, label: 'Hàm vectornorm(x)' }),
  check.matrix('u', { weight: 2, label: 'Vector cột chuẩn 1 từng hàng u' }),
  check.matrix('v', { weight: 1, label: 'Vector tổng đan dấu các cột v' }),
  check.matrix('w', { weight: 1, label: 'Vector w = u .* v' }),
  check.matrix('F', { weight: 2, label: "Ma trận tích ngoài F = w * w'" }),
  check.value('G', { weight: 1, label: "Tích vô hướng G = w' * w" }),
  check.ast.notCalls(['norm'], { weight: 0, verdict: 'requirement', label: 'Không gọi hàm norm' }),
]);
