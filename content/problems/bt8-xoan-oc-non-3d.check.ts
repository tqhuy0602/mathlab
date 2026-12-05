import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.matrix('x', { weight: 2, tol: 1e-6, label: 'Vector x' }),
  check.matrix('y', { weight: 2, tol: 1e-6, label: 'Vector y' }),
  check.matrix('z', { weight: 1, tol: 1e-6, label: 'Vector z' }),
  check.figure({ figures: 1, lines: 1, colors: ['b'], lineStyles: ['-'], xlabel: true, ylabel: true, title: true, grid: true }, { weight: 3, label: 'Đường 3D màu xanh dương nét liền, bật lưới và đủ nhãn' }),
  check.ast.calls(['plot3', 'zlabel'], { weight: 2, label: 'Dùng plot3 và zlabel' }),
]);
