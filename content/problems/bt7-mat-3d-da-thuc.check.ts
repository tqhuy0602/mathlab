import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.matrix('Z', { weight: 3, tol: 1e-6, label: 'Ma trận cao độ Z' }),
  check.surface({ weight: 4, samples: 20, tol: 1e-6, label: 'Dữ liệu hai mặt surf và meshc' }),
  check.figure({ figures: 1, subplots: 2, xlabel: true, ylabel: true, title: true }, { weight: 1, label: '2 ô subplot đủ nhãn' }),
  check.ast.calls(['meshgrid', 'subplot', 'surf', 'meshc'], { weight: 2, label: 'Dùng meshgrid, subplot, surf và meshc' }),
]);
