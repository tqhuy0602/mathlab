import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.matrix('xk', { weight: 2, tol: 1e-6, label: 'Vector số hạng xk' }),
  check.matrix('S', { weight: 3, tol: 1e-6, label: 'Vector 20 tổng riêng S' }),
  check.figure({ figures: 1, lines: 2, colors: ['b', 'r'], lineStyles: ['--', '-'], xlabel: true, ylabel: true, title: true, legend: true, grid: true }, { weight: 3, label: '2 đường đúng màu, nét, nhãn và chú giải' }),
  check.ast.calls(['hold', 'legend'], { weight: 2, label: 'Dùng hold on và legend' }),
]);
