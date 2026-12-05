import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.surface({ weight: 5, samples: 20, tol: 1e-6, label: 'Tọa độ mặt xuyến (X, Y, Z)' }),
  check.figure({ figures: 1, xlabel: true, ylabel: true, title: true }, { weight: 3, label: 'Đủ nhãn trục và tiêu đề' }),
  check.ast.calls(['meshgrid', 'mesh', 'zlabel'], { weight: 2, label: 'Dùng meshgrid, mesh và zlabel' }),
]);
