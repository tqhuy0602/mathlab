import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.surface({ weight: 5, samples: 20, tol: 1e-6, label: 'Dữ liệu hai mặt trụ giao nhau' }),
  check.figure({ figures: 1, xlabel: true, ylabel: true, title: true }, { weight: 2, label: 'Đủ nhãn và tiêu đề' }),
  check.ast.calls(['meshgrid', 'mesh', 'hold', 'zlabel'], { weight: 3, label: 'Dùng meshgrid, mesh, hold và zlabel' }),
]);
