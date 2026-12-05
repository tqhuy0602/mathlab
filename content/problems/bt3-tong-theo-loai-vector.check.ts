import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.value('S_chan', { weight: 2, label: 'Tổng các số chẵn S_chan' }),
  check.value('S_le', { weight: 2, label: 'Tổng các số lẻ S_le' }),
  check.value('S_nt_le', { weight: 3, label: 'Tổng các số nguyên tố lẻ S_nt_le' }),
  check.value('S_cp', { weight: 3, label: 'Tổng các số chính phương S_cp' }),
]);
