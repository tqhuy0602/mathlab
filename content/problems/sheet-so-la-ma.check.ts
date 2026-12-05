import { defineChecks, check } from '@mlab/checks';

export default defineChecks([
  check.fn('roman2dec', [['IV'], ['IX'], ['XLII'], ['XC'], ['CDXLIV'], ['MCMXCIV'], ['MMXXVI']], { weight: 8, label: 'Hàm roman2dec đúng các quy tắc cộng và trừ' }),
  check.ast.uses('for', { weight: 2, label: 'Dùng vòng lặp for' }),
]);
