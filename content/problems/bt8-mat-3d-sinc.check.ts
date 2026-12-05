import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.matrix('Z', { weight: 3, tol: 1e-5, label: 'Ma trận Z (không bị NaN tại gốc)' }),
  check.surface({ weight: 4, samples: 20, tol: 1e-5, label: 'Dữ liệu mặt surfc' }),
  check.figure({ figures: 1, xlabel: true, ylabel: true, title: true }, { weight: 1, label: 'Đủ nhãn và tiêu đề' }),
  check.ast.calls(['meshgrid', 'surfc', 'zlabel'], { weight: 2, label: 'Dùng meshgrid, surfc và zlabel' }),
]);
