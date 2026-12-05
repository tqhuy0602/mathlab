import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.surface({ weight: 5, samples: 20, tol: 1e-6, label: 'Tọa độ mặt dải Möbius' }),
  check.figure({ figures: 1, xlabel: true, ylabel: true, title: true }, { weight: 3, label: 'Đủ nhãn trục và tiêu đề' }),
  check.ast.calls(['meshgrid', 'surf', 'zlabel'], { weight: 2, label: 'Dùng meshgrid, surf và zlabel' }),
]);
