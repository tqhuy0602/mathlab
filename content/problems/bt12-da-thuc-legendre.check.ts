import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.matrix('P', { weight: 5, tol: 1e-6, label: 'Ma trận 6 đa thức Legendre P (6x100)' }),
  check.figure({ figures: 1, lines: 6, xlabel: true, ylabel: true, title: true, legend: true, grid: true }, { weight: 3, label: '6 đường đồ thị trên cùng hệ trục, đủ nhãn và chú giải' }),
  check.ast.uses('for', { weight: 2, label: 'Dùng vòng lặp for truy hồi' }),
]);
