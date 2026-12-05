import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.matrix('x', { weight: 2, tol: 1e-6, label: 'Vector tọa độ x' }),
  check.matrix('y', { weight: 2, tol: 1e-6, label: 'Vector tọa độ y' }),
  check.figure({ figures: 1, lines: 1, colors: ['m'], lineStyles: ['-'], xlabel: true, ylabel: true, title: true, grid: true }, { weight: 4, label: 'Đường màu tím nét liền, bật lưới và đủ nhãn' }),
  check.ast.calls(['plot', 'axis'], { weight: 2, label: 'Dùng plot và axis equal' }),
]);
