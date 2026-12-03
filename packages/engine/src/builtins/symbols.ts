import { runtime } from '../errors';
import type { SourcePos } from '../types';
import { evaluateSymbol, makeSymbol, readSymbol, symbolicOperation, variables } from '../symbolic';
import { char, num, scalar, string, sym } from '../values';
import { registrar } from './registry';

const { entries, add } = registrar('symbolic');
export { entries as symbolicBuiltins };

add('syms', 'names', 'Khai báo một hoặc nhiều biến symbolic trong workspace', "'x', 'y'", (args, ctx) => {
  for (const arg of args) {
    const name = string(arg, ctx.pos);
    if (!/^[A-Za-z]\w*$/.test(name)) runtime('dùng tên biến hợp lệ sau syms.', ctx.pos, 'symbolic-not-declared');
    ctx.set(name, sym(name));
  }
}, 1);
add('sym', 'A', 'Chuyển số hoặc chuỗi biểu thức thành giá trị symbolic', "'x^2 + 1'", ([v], ctx) => makeSymbol(v, ctx.pos), 1, 1);

for (const [name, signature, desc, example, min, max] of [
  ['int', 'f, x, a, b', 'Tìm nguyên hàm hoặc tích phân xác định của biểu thức', "sym('x^2')", 1, 4],
  ['subs', 'f, x, value', 'Thay biến symbolic bằng số hoặc biểu thức khác', "sym('x^2'), 3", 2, 3],
  ['simplify', 'f', 'Rút gọn biểu thức symbolic', "sym('x+x')", 1, 1],
  ['expand', 'f', 'Khai triển các tích và đa thức symbolic', "sym('(x+1)^2')", 1, 1],
  ['solve', 'equation, x', 'Giải phương trình một ẩn bậc một hoặc bậc hai với nghiệm thực', "sym('x^2-4')", 1, 2],
] as const) add(name, signature, desc, example, (args, ctx) => {
  const answer = symbolicOperation(name, args, ctx.tick, ctx.pos);
  return Array.isArray(answer) ? num(answer, answer.length, 1) : answer;
}, min, max);

add('pretty', 'f', 'In biểu thức symbolic dưới dạng dễ đọc', "sym('x^2 + 1')", ([v], ctx) => {
  const result = makeSymbol(v, ctx.pos);
  if (result.type !== 'sym') runtime('cần biểu thức symbolic để hiển thị.', ctx.pos);
  if (ctx.nargout) return char(result.text);
  ctx.write(result.text + '\n');
}, 1, 1);

export function symbolDouble(value: string, pos: SourcePos) {
  const expression = readSymbol(sym(value), pos);
  if (variables(expression).size) runtime('double cần biểu thức symbolic đã được thay hết các biến.', pos);
  return scalar(evaluateSymbol(expression));
}
