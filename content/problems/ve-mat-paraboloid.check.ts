import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.surface({ weight: 5, samples: 20, label: 'Dữ liệu mặt paraboloid z = x^2 + y^2' }),
  check.figure(
    { figures: 1, xlabel: true, ylabel: true, title: true },
    { weight: 3, label: 'Có 1 figure, đủ xlabel, ylabel và title' },
  ),
  check.ast.calls(['meshgrid', 'surf', 'zlabel'], {
    weight: 2,
    label: 'Dùng meshgrid, surf và zlabel',
  }),
]);
