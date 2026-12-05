import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.figure({ figures: 1, lines: 1, colors: ['b'], lineStyles: ['-.'], xlabel: true, ylabel: true, title: true, legend: true, grid: true }, { weight: 7, label: 'Đường xanh dương nét gạch chấm, đủ nhãn và chú giải' }),
  check.ast.calls(['plot', 'legend', 'grid'], { weight: 3, label: 'Dùng plot, legend và grid' }),
]);
