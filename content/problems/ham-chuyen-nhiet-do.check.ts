import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.fn('c2f', [[0], [100], [-40], [37], [[0, 20, 37, 100]]], {
    weight: 10,
    randomCases: 8,
    label: 'Hàm c2f đúng với số vô hướng và vector',
  }),
]);
