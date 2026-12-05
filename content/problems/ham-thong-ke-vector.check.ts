import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.fn(
    'thongke',
    [
      [[4, 1, 9, 2]],
      [[-5, 0, 5, 10]],
      [[7]],
      [[2.5, 3.5, 4.5, 5.5]],
      [[-10, -2, -8, -4]],
    ],
    {
      weight: 10,
      nargout: 3,
      label: 'Hàm thongke trả về đúng [nho, lon, tb]',
    },
  ),
]);
