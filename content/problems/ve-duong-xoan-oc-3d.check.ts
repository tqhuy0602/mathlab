import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.matrix('x', { weight: 2, label: 'Vector tọa độ x = cos(t)', tol: 1e-6 }),
  check.matrix('y', { weight: 2, label: 'Vector tọa độ y = sin(t)', tol: 1e-6 }),
  check.matrix('z', { weight: 1, label: 'Vector tọa độ z = t', tol: 1e-6 }),
  check.figure(
    {
      figures: 1,
      lines: 1,
      colors: ['r'],
      lineStyles: ['-'],
      xlabel: true,
      ylabel: true,
      title: true,
      grid: true,
    },
    { weight: 3, label: 'Đường 3D màu đỏ nét liền, bật lưới và đủ nhãn' },
  ),
  check.ast.calls(['plot3', 'zlabel'], { weight: 2, label: 'Dùng plot3 và zlabel' }),
]);
