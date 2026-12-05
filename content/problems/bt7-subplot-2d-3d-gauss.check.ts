import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.surface({ weight: 5, samples: 20, tol: 1e-6, label: 'Mặt Gauss 3D' }),
  check.figure({ figures: 1, subplots: 2, lines: 1, xlabel: true, ylabel: true, title: true, grid: true }, { weight: 3, label: '2 ô subplot gồm 1 đường 2D và mặt 3D' }),
  check.ast.calls(['subplot', 'plot', 'meshgrid', 'surf'], { weight: 2, label: 'Dùng subplot, plot, meshgrid và surf' }),
]);
