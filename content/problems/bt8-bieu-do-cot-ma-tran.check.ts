import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.matrix('A', { weight: 2, label: 'Ma trận dữ liệu A' }),
  check.figure({ figures: 1, subplots: 1, xlabel: true, ylabel: true, title: true, legend: true, grid: true }, { weight: 6, label: 'Biểu đồ đủ nhãn, tiêu đề, chú giải và lưới' }),
  check.ast.calls(['bar', 'legend'], { weight: 2, label: 'Dùng bar và legend' }),
]);
