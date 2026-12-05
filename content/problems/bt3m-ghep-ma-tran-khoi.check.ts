import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.matrix('B', { weight: 4, label: 'Ma trận khối B (6x6)' }),
  check.matrix('A', { weight: 4, label: 'Ma trận bàn cờ A (4x8)' }),
  check.ast.calls(['eye', 'ones'], { weight: 2, label: 'Dùng eye và ones' }),
]);
