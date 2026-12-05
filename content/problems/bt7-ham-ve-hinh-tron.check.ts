import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.fn('hinhtron', [[[0, 0], 4], [[2, -3], 5], [[-1, 1], 2]], { weight: 6, tol: 1e-6, label: 'Hàm hinhtron trả đúng tọa độ đường tròn' }),
  check.figure({ figures: 1, xlabel: true, ylabel: true, title: true, grid: true }, { weight: 2, label: 'Vẽ đường tròn có lưới và nhãn' }),
  check.ast.calls(['plot', 'axis'], { weight: 2, label: 'Dùng plot và axis equal' }),
]);
