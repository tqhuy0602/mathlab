import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.surface({ weight: 4, samples: 20, tol: 1e-6, label: 'Mặt hyperboloid 3D' }),
  check.figure({ figures: 1, subplots: 2, lines: 1, colors: ['b'], lineStyles: ['--'], xlabel: true, ylabel: true, title: true, grid: true }, { weight: 4, label: '2 ô subplot đúng kiểu nét, màu và nhãn' }),
  check.ast.calls(['subplot', 'plot', 'meshgrid', 'surf'], { weight: 2, label: 'Dùng subplot, plot, meshgrid và surf' }),
]);
