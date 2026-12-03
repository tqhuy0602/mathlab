import { runtime } from '../errors';
import { displayNumber, formatValue, type FormatMode } from '../format';
import type { MValue, SourcePos } from '../types';
import { capacity, cell, char, className, count, empty, equal, integerLimits, logical, num, number, numeric, real, scalar,
  string, struct, toInteger, type IntegerClass } from '../values';
import { registrar, type BuiltinContext } from './registry';

const io = registrar('io');
const strings = registrar('string');
const control = registrar('control');
const conversions = registrar('numeric');

function escapes(format: string): string {
  return format.replace(/\\([nrtbfva\\])/g, (_, c: string) =>
    ({ n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', v: '\v', a: '\x07', '\\': '\\' })[c]!);
}

function formatString(format: string, args: MValue[], ctx: BuiltinContext): string {
  const spec = /%(?:%|([-+ 0#]*)(\d*)(?:\.(\d+))?([diuoxXfFeEgGcs]))/g;
  const template = escapes(format);
  const matches = [...template.matchAll(spec)];
  const tokens = args.flatMap<string | number>(v => v.type === 'char' ? [v.text] : numeric(v, ctx.pos).data);
  if (!matches.some(m => m[0] !== '%%')) return template.replace(/%%/g, '%');
  let index = 0;
  let result = '';
  do {
    let from = 0;
    for (const match of matches) {
      const [source, flags = '', width = '', precision, kind] = match;
      const offset = match.index!;
      result += template.slice(from, offset);
      from = offset + source.length;
      if (!kind) { result += '%'; continue; }
      if (index >= tokens.length) return result;
      const raw = tokens[index++]!;
      const size = Number(width), digits = precision === undefined ? 6 : Number(precision);
      if (size > 100_000 || digits > 100) runtime('giảm độ rộng hoặc độ chính xác trong định dạng.', ctx.pos);
      let value = '';
      if (kind === 's') value = precision === undefined ? String(raw) : String(raw).slice(0, digits);
      else if (kind === 'c') value = typeof raw === 'number' ? String.fromCharCode(raw) : raw;
      else {
        const n = typeof raw === 'number' ? raw : raw.charCodeAt(0);
        if (!Number.isFinite(n)) value = displayNumber(n);
        else if (/[diuoxX]/.test(kind)) {
          if (kind === 'o' || kind.toLowerCase() === 'x') value = Math.trunc(n).toString(kind === 'o' ? 8 : 16);
          else value = String(kind === 'u' && n < 0 ? n >>> 0 : Math.trunc(n));
          if (precision !== undefined) value = value.startsWith('-') ? '-' + value.slice(1).padStart(digits, '0') : value.padStart(digits, '0');
          if (flags.includes('#') && n !== 0 && /[oxX]/.test(kind)) value = (kind === 'o' ? '0' : '0x') + value;
        } else if (kind.toLowerCase() === 'f') value = n.toFixed(digits);
        else if (kind.toLowerCase() === 'e') value = n.toExponential(digits);
        else {
          const p = Math.max(1, digits), exp = n === 0 ? 0 : Math.floor(Math.log10(Math.abs(n)));
          value = exp < -4 || exp >= p ? n.toExponential(p - 1) : n.toPrecision(p);
          if (!flags.includes('#')) value = value.replace(/(\.\d*?)0+(?=e|$)|\.(?=e|$)/g, '$1').replace(/\.(?=e|$)/g, '');
        }
        value = value.replace(/e([+-])(\d)$/, 'e$10$2');
        if (kind === kind.toUpperCase()) value = value.toUpperCase();
        if (!value.startsWith('-') && (flags.includes('+') || flags.includes(' '))) value = (flags.includes('+') ? '+' : ' ') + value;
      }
      if (flags.includes('-')) value = value.padEnd(size);
      else if (flags.includes('0') && !/[cs]/.test(kind)) {
        const prefix = value.match(/^[+ -]|^0[xX]/)?.[0] ?? '';
        value = prefix + value.slice(prefix.length).padStart(Math.max(0, size - prefix.length), '0');
      } else value = value.padStart(size);
      result += value;
      if (result.length > 4_000_000) runtime('chuỗi kết quả quá dài. Hãy giảm số phần tử được định dạng.', ctx.pos);
      if (index % 256 === 0) ctx.tick();
    }
    result += template.slice(from);
  } while (index < tokens.length);
  return result;
}

io.add('disp', 'A', 'Hiển thị giá trị trong Command Window', "'Xin chào'", ([v], ctx) => {
  ctx.write(formatValue(v!, ctx.getFormat(), true, ctx.tick) + '\n');
}, 1, 1);
io.add('fprintf', 'format, A', 'In dữ liệu theo định dạng và trả về số ký tự đã in', "'x = %.2f\\n', pi", ([f, ...args], ctx) => {
  const text = formatString(string(f, ctx.pos), args, ctx);
  ctx.write(text);
  if (ctx.nargout > 0) return scalar(text.length);
}, 1);
io.add('input', 'prompt, mode', 'Đọc dữ liệu nhập, dùng s để nhận nguyên chuỗi', "'Nhập n: '", ([prompt, mode], ctx) => {
  if (mode && string(mode, ctx.pos) !== 's') runtime('đối số thứ hai của input cần là chuỗi s.', ctx.pos);
  return ctx.input(string(prompt, ctx.pos), Boolean(mode));
}, 1, 2);
io.add('format', 'mode', 'Chọn định dạng số và khoảng cách dòng khi in', "'long'", (args, ctx) => {
  const mode = args.map(v => string(v, ctx.pos)).join(' ').trim().toLowerCase() || 'short';
  const normalized = mode.replace(/^(short|long)([eg])$/, '$1 $2');
  if (!['short', 'long', 'short e', 'long e', 'short g', 'long g', 'bank', 'rat', 'compact', 'loose'].includes(normalized)) {
    runtime('chọn định dạng số như short, long, bank hoặc rat.', ctx.pos);
  }
  ctx.setFormat(normalized as FormatMode | 'compact' | 'loose');
}, 0, 2);
io.add('clc', '', 'Xóa nội dung Command Window', '', (_, ctx) => { ctx.clc(); }, 0, 0);
io.add('who', '', 'Hiển thị tên các biến trong workspace', '', (_, ctx) => { ctx.write(ctx.names().join('  ') + '\n'); }, 0, 0);
io.add('whos', '', 'Hiển thị tên, kích thước và kiểu của các biến', '', (_, ctx) => {
  ctx.write('  Name           Size          Class\n');
  for (const name of ctx.names()) {
    const value = ctx.get(name)!;
    const size = 'rows' in value ? `${value.rows}x${value.cols}` : '1x1';
    ctx.write(`  ${name.padEnd(15)}${size.padEnd(14)}${className(value)}\n`);
  }
}, 0, 0);

strings.add('sprintf', 'format, A', 'Tạo chuỗi theo mẫu định dạng', "'x = %.2f', pi", ([f, ...args], ctx) =>
  char(formatString(string(f, ctx.pos), args, ctx)), 1);
strings.add('num2str', 'A, precision', 'Đổi một số hoặc ma trận thành chuỗi', 'pi, 4', ([v, precision], ctx) => {
  const a = numeric(v, ctx.pos);
  if (!precision) return char(formatValue(a, 'short g', false));
  if (precision.type === 'char') {
    return char(Array.from({ length: a.rows }, (_, r) => Array.from({ length: a.cols }, (_, c) =>
      formatString(precision.text, [scalar(a.data[c * a.rows + r]!)], ctx)).join('  ')).join('\n'));
  }
  const digits = number(precision, ctx.pos);
  if (!Number.isInteger(digits) || digits < 1 || digits > 100) runtime('độ chính xác cần là số nguyên từ 1 đến 100.', ctx.pos);
  return char(Array.from({ length: a.rows }, (_, r) => Array.from({ length: a.cols }, (_, c) => {
    const x = a.data[c * a.rows + r]!;
    return Number.isFinite(x) ? String(Number(x.toPrecision(digits))) : displayNumber(x);
  }).join('  ')).join('\n'));
}, 1, 2);

function readDouble(text: string): [number, number] {
  const value = text.trim();
  const token = '(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[eEdD][+-]?\\d+)?|Inf(?:inity)?|NaN';
  const read = (x: string) => Number(x.replace(/[dD]/, 'e').replace(/inf(?:inity)?/i, 'Infinity'));
  if (new RegExp(`^[+-]?(?:${token})$`, 'i').test(value)) return [read(value), 0];
  const both = value.match(new RegExp(`^([+-]?(?:${token}))\\s*([+-])\\s*((?:${token})?)\\s*[ij]$`, 'i'));
  if (both) return [read(both[1]!), (both[2] === '-' ? -1 : 1) * (both[3] ? read(both[3]) : 1)];
  const imag = value.match(new RegExp(`^([+-]?)\\s*((?:${token})?)\\s*[ij]$`, 'i'));
  if (imag) return [0, (imag[1] === '-' ? -1 : 1) * (imag[2] ? read(imag[2]) : 1)];
  return [NaN, 0];
}
strings.add('str2double', 'text', 'Đọc một số từ chuỗi, trả NaN khi dữ liệu không hợp lệ', "'3.14'", ([v], ctx) => {
  const inputs = v!.type === 'cell' ? v!.items.map(item => item.type === 'char' ? item.text : '') :
    v!.type === 'char' && v!.rows > 1 ? v!.text.split('\n') : [string(v, ctx.pos)];
  const parsed = inputs.map(readDouble);
  return num(parsed.map(x => x[0]), v!.type === 'cell' || v!.type === 'char' ? v!.rows : 1,
    v!.type === 'cell' ? v!.cols : 1, parsed.some(x => x[1] !== 0) ? parsed.map(x => x[1]) : undefined);
}, 1, 1);
strings.add('str2num', 'text', 'Đọc biểu thức số hoặc ma trận từ chuỗi', "'1 2; 3 4'", ([v], ctx) => {
  const text = string(v, ctx.pos).trim();
  const value = ctx.readNumeric(text);
  return ctx.nargout > 1 ? [value ?? empty(), logical([value !== undefined])] : value ?? empty();
}, 1, 1);
strings.add('strcat', 'text1, text2', 'Nối các chuỗi ký tự, bỏ khoảng trắng cuối mỗi chuỗi', "'MAT', 'LAB'", (args, ctx) =>
  char(args.map(v => string(v, ctx.pos).trimEnd()).join('')), 1);
for (const [name, desc, transform] of [
  ['upper', 'Đổi chuỗi thành chữ hoa', (s: string) => s.toUpperCase()],
  ['lower', 'Đổi chuỗi thành chữ thường', (s: string) => s.toLowerCase()],
  ['strtrim', 'Bỏ khoảng trắng đầu và cuối chuỗi', (s: string) => s.trim()],
] as const) strings.add(name, 'text', desc, "' Matlab '", ([v], ctx) => char(transform(string(v, ctx.pos))), 1, 1);
strings.add('strrep', 'text, old, new', 'Thay mọi đoạn khớp trong chuỗi', "'a-b-a', 'a', 'x'", ([v, before, after], ctx) => {
  const text = string(v, ctx.pos), search = string(before, ctx.pos);
  return char(search ? text.replaceAll(search, () => string(after, ctx.pos)) : text);
}, 3, 3);
strings.add('strsplit', 'text, delimiter', 'Tách chuỗi thành cell chứa các đoạn', "'a,b,c', ','", ([v, sep], ctx) => {
  const text = string(v, ctx.pos);
  if (!sep) return cell(text.trim().split(/\s+/).map(char));
  const separators = sep.type === 'cell' ? sep.items.map(v => string(v, ctx.pos)) : [string(sep, ctx.pos)];
  if (separators.some(s => !s)) return cell(text.split('').map(char));
  const filter = separators.map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  return cell(text.split(new RegExp(`(?:${filter})+`)).map(char));
}, 1, 2);
for (const [name, desc, cmp] of [
  ['strcmp', 'So sánh hai chuỗi có phân biệt chữ hoa', (a: string, b: string) => a === b],
  ['strcmpi', 'So sánh hai chuỗi không phân biệt chữ hoa', (a: string, b: string) => a.toLowerCase() === b.toLowerCase()],
  ['contains', 'Kiểm tra chuỗi có chứa một đoạn', (a: string, b: string) => a.includes(b)],
] as const) strings.add(name, 'text1, text2', desc, "'MATLAB', 'MAT'", ([a, b], ctx) =>
  logical([cmp(string(a, ctx.pos), string(b, ctx.pos))]), 2, 2);

const predicates: Record<string, [string, (v: MValue) => boolean]> = {
  isnumeric: ['Kiểm tra giá trị có kiểu số', v => v.type === 'double'],
  ischar: ['Kiểm tra giá trị có kiểu ký tự', v => v.type === 'char'],
  islogical: ['Kiểm tra giá trị có kiểu logic', v => v.type === 'logical'],
  iscell: ['Kiểm tra giá trị có kiểu cell', v => v.type === 'cell'],
  isstruct: ['Kiểm tra giá trị có kiểu struct', v => v.type === 'struct'],
  isreal: ['Kiểm tra giá trị có phần ảo bằng 0', v => v.type !== 'double' || !v.imag?.some(x => x !== 0)],
};
for (const [name, [desc, test]] of Object.entries(predicates)) {
  control.add(name, 'A', desc, '42', ([v]) => logical([test(v!)]), 1, 1);
}
for (const [name, desc, test] of [
  ['isnan', 'Kiểm tra các phần tử NaN', Number.isNaN],
  ['isinf', 'Kiểm tra các phần tử vô cực', (n: number) => Math.abs(n) === Infinity],
  ['isfinite', 'Kiểm tra các phần tử hữu hạn', Number.isFinite],
] as const) {
  control.add(name, 'A', desc, '[0 Inf NaN]', ([v], ctx) => {
    const a = numeric(v, ctx.pos);
    return logical(a.data.map((x, i) => name === 'isfinite' ? test(x) && test(a.imag?.[i] ?? 0) :
      test(x) || test(a.imag?.[i] ?? 0)), a.rows, a.cols);
  }, 1, 1);
}
control.add('isequal', 'A, B', 'Kiểm tra các giá trị cùng kích thước và bằng nhau', '2, 1+1', ([v, ...other]) =>
  logical([other.every(w => equal(v!, w))]), 2);
control.add('isequaln', 'A, B', 'So sánh giá trị và coi hai phần tử NaN là bằng nhau', 'NaN, NaN', ([v, ...other]) =>
  logical([other.every(w => equal(v!, w, (x, y) => x === y || (Number.isNaN(x) && Number.isNaN(y))))]), 2);
control.add('class', 'A', 'Trả về tên kiểu dữ liệu', '{1}', ([v]) => char(className(v!)), 1, 1);
control.add('exist', 'name, kind', 'Kiểm tra tên biến, file hàm hoặc builtin có tồn tại', "'sin', 'builtin'", ([v, kind], ctx) => {
  const name = string(v, ctx.pos);
  const found = ctx.has(name);
  if (!kind) return scalar(found);
  const type = string(kind, ctx.pos);
  const id = type === 'var' ? 1 : type === 'file' ? 2 : type === 'builtin' ? 5 : 0;
  return scalar((type === 'builtin' && ctx.isBuiltin(name)) ? 5 : found === id ? found : 0);
}, 1, 2);
control.add('clear', 'names', 'Xóa các biến được chỉ định hoặc xóa workspace', "'x'", (args, ctx) => { ctx.clear(args.map(v => string(v, ctx.pos))); });
control.add('nargin', 'fun', 'Đếm đối số đã nhận hoặc số tham số của hàm được hỏi', '@sin', ([v], ctx) =>
  scalar(v ? ctx.arity(v, false) : ctx.nargin), 0, 1);
control.add('nargout', 'fun', 'Đếm số đầu ra đang được yêu cầu hoặc số đầu ra khai báo', '@sin', ([v], ctx) =>
  scalar(v ? ctx.arity(v, true) : ctx.outputs), 0, 1);
control.add('rng', 'seed', 'Đặt seed cho rand, randi và randn', '42', ([v], ctx) => {
  const seed = v?.type === 'char' && v.text === 'default' ? 0 : number(v, ctx.pos);
  if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff) runtime('seed cần là số nguyên từ 0 đến 2^32−1.', ctx.pos);
  ctx.seed(seed);
}, 1, 1);
control.add('error', 'message', 'Dừng thực thi và báo lỗi với thông điệp đã cho', "'Dữ liệu không hợp lệ'", ([v], ctx) =>
  runtime(string(v, ctx.pos), ctx.pos), 1, 1);
control.add('assert', 'condition, message', 'Dừng thực thi nếu điều kiện kiểm tra sai', '2 + 2 == 4', ([v, message], ctx) => {
  const a = numeric(v, ctx.pos);
  if (!count(a) || !a.data.every((x, i) => x !== 0 || (a.imag?.[i] ?? 0) !== 0)) {
    runtime(message ? string(message, ctx.pos) : 'điều kiện trong assert chưa đúng.', ctx.pos);
  }
}, 1, 2);
control.add('cell', 'm, n', 'Tạo mảng cell, mỗi ô ban đầu rỗng', '2, 3', ([m, n], ctx) => {
  const dimensions = m ? numeric(m, ctx.pos).data : [0];
  if (dimensions.length < 1 || dimensions.length > 2) runtime('cell cần một hoặc hai kích thước.', ctx.pos);
  const r = dimensions[0]!, c = n ? number(n, ctx.pos) : dimensions.at(-1)!;
  return cell(Array(capacity(r, c, ctx.pos)).fill(empty()), r, c);
}, 0, 2);
control.add('struct', 'field, value', 'Tạo struct từ các cặp tên trường và giá trị', "'x', 3", (args, ctx) => {
  if (args.length % 2) runtime('struct cần các cặp tên trường và giá trị.', ctx.pos);
  const fields: Record<string, MValue> = Object.create(null);
  for (let i = 0; i < args.length; i += 2) fields[fieldName(string(args[i], ctx.pos), ctx.pos)] = args[i + 1]!;
  return struct(fields);
});
control.add('isfield', 'S, name', 'Kiểm tra trường có trong struct', "struct('x', 2), 'x'", ([v, name], ctx) =>
  logical([v?.type === 'struct' && Object.hasOwn(v.fields, string(name, ctx.pos))]), 2, 2);
control.add('fieldnames', 'S', 'Liệt kê tên trường của struct theo cột', "struct('x', 2)", ([v], ctx) => {
  if (v?.type !== 'struct') runtime('fieldnames cần một struct.', ctx.pos);
  const names = Object.keys(v.fields);
  return cell(names.map(char), names.length, 1);
}, 1, 1);
for (const type of Object.keys(integerLimits) as IntegerClass[]) {
  conversions.add(type, 'A', `Đổi sang ${type}, làm tròn và giới hạn trong miền biểu diễn`, '[1.5 300]', ([v], ctx) => {
    const a = real(v, ctx.pos);
    const data = a.data.map((x, i) => {
      if (i % 1024 === 0) ctx.tick();
      return toInteger(x, type);
    });
    return num(data, a.rows, a.cols, undefined, type);
  }, 1, 1);
}
control.add('double', 'A', 'Chuyển giá trị số, ký tự hoặc biểu thức symbolic hằng thành double', "'ABC'", ([v], ctx) => {
  if (v?.type === 'sym') return ctx.symbolDouble(v);
  const a = numeric(v, ctx.pos);
  return a.integerClass ? num(a.data, a.rows, a.cols, a.imag) : a;
}, 1, 1);
control.add('logical', 'A', 'Chuyển các phần tử khác 0 thành true', '[0 2]', ([v], ctx) => {
  const a = numeric(v, ctx.pos);
  if (a.data.some(Number.isNaN) || a.imag?.some(Number.isNaN)) runtime('logical cần phần tử khác NaN.', ctx.pos);
  return logical(a.data.map((x, i) => x !== 0 || (a.imag?.[i] ?? 0) !== 0), a.rows, a.cols);
}, 1, 1);
control.add('char', 'A', 'Chuyển mã số thành chuỗi ký tự', '[65 66 67]', ([v], ctx) => {
  if (v?.type === 'char') return v;
  if (v?.type === 'sym' || v?.type === 'function_handle') return char(v.text);
  const a = numeric(v, ctx.pos);
  return { type: 'char', rows: a.rows, cols: a.cols, text: Array.from({ length: a.rows }, (_, i) =>
    Array.from({ length: a.cols }, (_, j) => String.fromCharCode(a.data[j * a.rows + i]!)).join('')).join('\n') };
}, 1, 1);

export function fieldName(name: string, pos: SourcePos): string {
  if (!/^[A-Za-z_]\w*$/.test(name)) runtime('tên trường struct cần là tên MATLAB hợp lệ.', pos);
  return name;
}

export const ioBuiltins = { ...io.entries, ...strings.entries, ...control.entries, ...conversions.entries };
