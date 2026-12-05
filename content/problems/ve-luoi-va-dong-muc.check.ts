import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.matrix('Z', { weight: 3, label: 'Ma trận cao độ Z', tol: 1e-6, tags: ['dot-operator'] }),
  check.surface({ weight: 4, samples: 20, tol: 1e-6, label: 'Dữ liệu lưới đường đồng mức contour' }),
  check.figure(
    { figures: 1, xlabel: true, ylabel: true, title: true },
    { weight: 1, label: 'Có nhãn trục và tiêu đề' },
  ),
  check.ast.calls(['meshgrid', 'contour'], { weight: 2, label: 'Dùng meshgrid và contour' }),
]);
