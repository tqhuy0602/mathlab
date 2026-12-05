import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.value('dem_am', { weight: 3, label: 'Số phần tử âm dem_am' }),
  check.value('dem_duong', { weight: 4, label: 'Số phần tử dương dem_duong' }),
  check.value('dem_khong', { weight: 3, label: 'Số phần tử bằng 0 dem_khong' }),
]);
