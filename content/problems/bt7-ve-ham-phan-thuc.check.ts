import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.matrix('y', { weight: 3, tol: 1e-6, label: 'Vector giá trị y = x./(1+x.^4)', tags: ['dot-operator'] }),
  check.figure({ figures: 1, lines: 1, colors: ['r'], lineStyles: ['-.'], xlabel: true, ylabel: true, title: true, legend: true, grid: true }, { weight: 5, label: 'Đường đỏ nét gạch chấm, đủ nhãn và chú giải' }),
  check.ast.calls(['plot', 'legend'], { weight: 2, label: 'Dùng plot và legend' }),
]);
