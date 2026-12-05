import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.matrix('vecC', { weight: 3, label: 'Vector vecC' }),
  check.matrix('Codd', { weight: 4, label: 'Vector các phần tử chỉ số lẻ Codd' }),
  check.matrix('Ceven', { weight: 3, label: 'Vector các phần tử chỉ số chẵn Ceven' }),
]);
