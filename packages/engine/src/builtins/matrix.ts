import { runtime } from '../errors';
import type { MValue } from '../types';
import { capacity, count, empty, logical, num, number, numeric, real, reshape, scalar,
  select, shape, string, transpose, type Numeric } from '../values';
import { eye, eliminate, matmul, solveLinear } from './linalg';
import { binary, broadcast } from './operators';
import { registrar, type BuiltinContext } from './registry';

const { entries, add } = registrar('matrix');
export { entries as matrixBuiltins };

function dims(args: MValue[], ctx: BuiltinContext): [number, number] {
  if (!args.length) return [1, 1];
  const values = args.length === 1 ? real(args[0], ctx.pos).data : args.map(v => number(v, ctx.pos));
  if (values.length < 1 || values.length > 2) runtime('cần một hoặc hai kích thước mảng.', ctx.pos);
  return [values[0]!, values.at(-1)!];
}

for (const [name, desc, generate] of [
  ['zeros', 'Tạo ma trận toàn số 0', () => 0],
  ['ones', 'Tạo ma trận toàn số 1', () => 1],
  ['rand', 'Tạo ma trận số ngẫu nhiên phân bố đều', (ctx: BuiltinContext) => ctx.random()],
  ['randn', 'Tạo ma trận số ngẫu nhiên phân bố chuẩn', (ctx: BuiltinContext) => ctx.normal()],
] as const) {
  add(name, 'm, n', desc, '2, 3', (args, ctx) => {
    const [rows, cols] = dims(args, ctx);
    const data = Array<number>(capacity(rows, cols, ctx.pos));
    if (name === 'zeros' || name === 'ones') data.fill(generate());
    else for (let i = 0; i < data.length; i++) {
      if (i % 1024 === 0) ctx.tick();
      data[i] = generate(ctx);
    }
    return num(data, rows, cols);
  }, 0, 2);
}
add('eye', 'm, n', 'Tạo ma trận đơn vị hoặc ma trận chữ nhật có đường chéo bằng 1', '3', (args, ctx) => eye(...dims(args, ctx), ctx.pos), 0, 2);
for (const [name, value] of [['true', true], ['false', false]] as const) {
  add(name, 'm, n', `Tạo mảng logic có mọi phần tử bằng ${name === 'true' ? 'đúng' : 'sai'}`, '2, 3', (args, ctx) => {
    const [rows, cols] = dims(args, ctx);
    return logical(Array<boolean>(capacity(rows, cols, ctx.pos)).fill(value), rows, cols);
  }, 0, 2);
}
add('randi', 'imax, m, n', 'Tạo số nguyên ngẫu nhiên trong một khoảng', '[1 6], 2, 3', ([limits, ...args], ctx) => {
  const bounds = real(limits, ctx.pos).data;
  const start = bounds.length === 1 ? 1 : bounds[0]!;
  const end = bounds.at(-1)!;
  if (![1, 2].includes(bounds.length) || !Number.isSafeInteger(start) || !Number.isSafeInteger(end) ||
      start > end || !Number.isSafeInteger(end - start + 1)) runtime('randi cần cận nguyên theo thứ tự tăng.', ctx.pos);
  const [rows, cols] = dims(args, ctx);
  return num(Array.from({ length: capacity(rows, cols, ctx.pos) }, (_, i) => {
    if (i % 1024 === 0) ctx.tick();
    return start + Math.floor(ctx.random() * (end - start + 1));
  }), rows, cols);
}, 1, 3);

add('linspace', 'a, b, n', 'Tạo n điểm cách đều, gồm hai đầu mút', '0, 1, 5', ([a, b, n], ctx) => {
  const start = number(a, ctx.pos), end = number(b, ctx.pos);
  const size = n ? Math.max(0, Math.floor(number(n, ctx.pos))) : 100;
  return num(Array.from({ length: capacity(1, size, ctx.pos) }, (_, i) =>
    i === size - 1 ? end : i === 0 ? start : start * (1 - i / (size - 1)) + end * i / (size - 1)));
}, 2, 3);
add('logspace', 'a, b, n', 'Tạo các điểm cách đều theo logarit cơ số 10', '0, 3, 4', (args, ctx) => {
  const values = entries.linspace!.run([args[0]!, args[1]!, args[2] ?? scalar(50)], ctx) as Numeric;
  return num(values.data.map(x => 10 ** x));
}, 2, 3);
add('size', 'A, dim', 'Trả về kích thước theo hàng, cột hoặc chiều được chọn', '[1 2; 3 4], 2', ([v, dim], ctx) => {
  const [rows, cols] = shape(v!);
  if (dim) {
    const d = real(dim, ctx.pos);
    if (!d.data.every(n => Number.isSafeInteger(n) && n >= 1)) runtime('chiều cần là số nguyên dương.', ctx.pos);
    return num(d.data.map(n => n === 1 ? rows : n === 2 ? cols : 1));
  }
  if (ctx.nargout > 1) return Array.from({ length: ctx.nargout }, (_, i) => scalar(i === 0 ? rows : i === 1 ? cols : 1));
  return num([rows, cols]);
}, 1, 2);
add('length', 'A', 'Lấy độ dài chiều lớn nhất của mảng', '[1 2 3]', ([v]) => scalar(count(v!) === 0 ? 0 : Math.max(...shape(v!))), 1, 1);
add('numel', 'A', 'Đếm số phần tử trong mảng', '[1 2; 3 4]', ([v]) => scalar(count(v!)), 1, 1);
add('ndims', 'A', 'Đếm số chiều của mảng hai chiều', '[1 2 3]', () => scalar(2), 1, 1);
add('isempty', 'A', 'Kiểm tra mảng rỗng', '[]', ([v]) => logical([count(v!) === 0]), 1, 1);
add('isscalar', 'A', 'Kiểm tra mảng có đúng một phần tử', '42', ([v]) => logical([count(v!) === 1]), 1, 1);
add('isvector', 'A', 'Kiểm tra mảng có một hàng hoặc một cột', '[1 2 3]', ([v]) => logical([shape(v!).includes(1)]), 1, 1);

function dimension(a: MValue, dim: MValue | undefined, ctx: BuiltinContext): number {
  if (!dim) return shape(a)[0] === 1 ? 2 : 1;
  const n = dim.type === 'char' && dim.text === 'all' ? Infinity : number(dim, ctx.pos);
  if (n !== Infinity && (!Number.isSafeInteger(n) || n < 1)) runtime('chiều cần là số nguyên dương.', ctx.pos);
  return n;
}

function slices(a: Numeric, dim: number): { groups: number; size: number; rows: number; cols: number; ix(g: number, i: number): number } {
  if (dim === Infinity) return { groups: 1, size: a.data.length, rows: 1, cols: 1, ix: (_, i) => i };
  if (dim === 1) return { groups: a.cols, size: a.rows, rows: 1, cols: a.cols, ix: (g, i) => g * a.rows + i };
  if (dim === 2) return { groups: a.rows, size: a.cols, rows: a.rows, cols: 1, ix: (g, i) => i * a.rows + g };
  return { groups: a.data.length, size: 1, rows: a.rows, cols: a.cols, ix: g => g };
}

const reductions = {
  sum: 'Tính tổng các phần tử', prod: 'Tính tích các phần tử', mean: 'Tính trung bình cộng',
  median: 'Tìm trung vị', max: 'Tìm giá trị lớn nhất và chỉ số của nó', min: 'Tìm giá trị nhỏ nhất và chỉ số của nó',
  any: 'Kiểm tra có phần tử khác 0', all: 'Kiểm tra mọi phần tử đều khác 0',
  cumsum: 'Tính tổng tích lũy', cumprod: 'Tính tích lũy theo phép nhân',
};
for (const [name, desc] of Object.entries(reductions)) {
  add(name, name === 'max' || name === 'min' ? 'A, B hoặc A, [], dim' : 'A, dim', desc, '[1 2 3]', ([v, b, d], ctx) => {
    const extreme = name === 'max' || name === 'min';
    const cumulative = name === 'cumsum' || name === 'cumprod';
    const logic = name === 'any' || name === 'all';
    const product = name === 'prod' || name === 'cumprod';
    const a = extreme || name === 'median' ? real(v, ctx.pos) : numeric(v, ctx.pos);
    if (extreme && b && count(b) && !(b.type === 'char' && b.text === 'all')) {
      if (d) runtime('dùng đối số thứ hai rỗng khi chọn chiều lấy cực trị.', ctx.pos);
      const other = real(b, ctx.pos);
      const { rows, cols, size, indices } = broadcast(a, other, ctx.pos);
      return num(Array.from({ length: size }, (_, i) => {
        if (i % 1024 === 0) ctx.tick();
        const [x, y] = indices(i);
        const left = a.data[x]!, right = other.data[y]!;
        if (Number.isNaN(left)) return right;
        if (Number.isNaN(right)) return left;
        return name === 'max' ? Math.max(left, right) : Math.min(left, right);
      }), rows, cols);
    }
    let { groups, size, rows, cols, ix } = slices(a, dimension(a, extreme ? d ?? (b?.type === 'char' ? b : undefined) : b, ctx));
    if (a.rows === 0 && a.cols === 0 && !b && !d) {
      if (extreme || cumulative) return extreme && ctx.nargout > 1 ? [empty(), empty()] : empty();
      groups = rows = cols = 1;
    }
    if (extreme && size === 0) {
      const result = num([], rows === a.rows ? rows : 0, cols === a.cols ? cols : 0);
      return ctx.nargout > 1 ? [result, result] : result;
    }
    const data: number[] = cumulative ? Array(a.data.length) : Array(groups);
    const imag = !logic && a.imag ? Array<number>(data.length).fill(0) : undefined;
    const indices: number[] = [];
    for (let g = 0; g < groups; g++) {
      let result = product || name === 'all' ? 1 : 0;
      let imaginary = 0;
      let selected = -1;
      const samples: number[] = [];
      for (let i = 0; i < size; i++) {
        if (i % 1024 === 0 && (size >= 1024 || g % 256 === 0)) ctx.tick();
        const j = ix(g, i), x = a.data[j]!, y = a.imag?.[j] ?? 0;
        if (logic) {
          const present = Boolean(x || y || Number.isNaN(x) || Number.isNaN(y));
          result = Number(name === 'all' ? Boolean(result) && present : Boolean(result) || present);
        } else if (extreme) {
          if (selected === -1 || Number.isNaN(result) || (name === 'max' ? x > result : x < result)) {
            result = x; selected = i;
          }
        } else if (name === 'median') samples.push(x);
        else if (product) {
          [result, imaginary] = imag ? [result * x - imaginary * y, result * y + imaginary * x] : [result * x, 0];
        } else {
          result += x;
          imaginary += y;
        }
        if (cumulative) {
          data[j] = result;
          if (imag) imag[j] = imaginary;
        }
      }
      if (name === 'mean') { result /= size; imaginary /= size; }
      if (name === 'median') {
        samples.sort((x, y) => x - y);
        result = samples.some(Number.isNaN) ? NaN : (samples[Math.floor(size / 2)]! + samples[Math.floor((size - 1) / 2)]!) / 2;
      }
      if (!cumulative) {
        data[g] = result;
        if (imag) imag[g] = imaginary;
      }
      if (extreme && ctx.nargout > 1) indices.push(selected + 1);
    }
    if (cumulative) [rows, cols] = shape(a);
    if (logic) return logical(data.map(Boolean), rows, cols);
    const result = num(data, rows, cols, imag);
    return extreme && ctx.nargout > 1 ? [result, num(indices, rows, cols)] : result;
  }, 1, name === 'max' || name === 'min' ? 3 : 2);
}

add('sort', 'A, dim, direction', 'Sắp xếp phần tử theo chiều và trả về chỉ số ban đầu', '[3 1 2]', ([v, dim, order], ctx) => {
  const a = real(v, ctx.pos);
  const dir = (dim?.type === 'char' ? dim : order);
  const direction = dir ? string(dir, ctx.pos) : 'ascend';
  if (!['ascend', 'descend'].includes(direction)) runtime('chọn ascend hoặc descend cho sort.', ctx.pos);
  const { groups, size, ix } = slices(a, dimension(a, dim?.type === 'char' ? undefined : dim, ctx));
  const data = Array<number>(a.data.length);
  const indices = ctx.nargout > 1 ? Array<number>(a.data.length) : undefined;
  for (let g = 0; g < groups; g++) {
    if (g % 256 === 0) ctx.tick();
    const order = Array.from({ length: size }, (_, i) => i).sort((i, j) =>
      (direction === 'ascend' ? 1 : -1) * (a.data[ix(g, i)]! - a.data[ix(g, j)]!) ||
      Number(Number.isNaN(a.data[ix(g, i)]!)) - Number(Number.isNaN(a.data[ix(g, j)]!)));
    order.forEach((index, i) => {
      data[ix(g, i)] = a.data[ix(g, index)]!;
      if (indices) indices[ix(g, i)] = index + 1;
    });
  }
  const result = num(data, a.rows, a.cols);
  return indices ? [result, num(indices, a.rows, a.cols)] : result;
}, 1, 3);

add('find', 'A, k, direction', 'Tìm chỉ số của các phần tử khác 0', '[0 1 0 2]', ([v, k, direction], ctx) => {
  const a = numeric(v, ctx.pos), limit = k ? number(k, ctx.pos) : a.data.length;
  const dir = direction ? string(direction, ctx.pos) : 'first';
  if (!Number.isSafeInteger(limit) || limit < 0 || !['first', 'last'].includes(dir)) runtime('find cần số lượng không âm và hướng first hoặc last.', ctx.pos);
  const indices: number[] = [];
  for (let i = 0; i < a.data.length && indices.length < limit; i++) {
    if (i % 1024 === 0) ctx.tick();
    const offset = dir === 'first' ? i : a.data.length - i - 1;
    if (a.data[offset] !== 0 || (a.imag?.[offset] ?? 0) !== 0) indices.push(offset);
  }
  if (dir === 'last') indices.reverse();
  const row = a.rows === 1;
  const r = row ? 1 : indices.length, c = row ? indices.length : 1;
  const make = (f: (i: number) => number) => num(indices.map(f), r, c);
  if (ctx.nargout <= 1) return make(i => i + 1);
  return [make(i => i % a.rows + 1), make(i => Math.floor(i / a.rows) + 1), select(v!, indices, r, c)];
}, 1, 3);

add('reshape', 'A, m, n', 'Đổi kích thước mảng và giữ thứ tự theo cột', '1:6, 2, 3', ([v, m, n], ctx) => {
  if (!n) {
    const d = real(m, ctx.pos).data;
    if (d.length !== 2) runtime('reshape cần hai kích thước.', ctx.pos);
    return reshape(v!, d[0]!, d[1]!, ctx.pos);
  }
  const size = count(v!);
  if (!count(m!) && !count(n)) runtime('reshape chỉ suy ra được một chiều.', ctx.pos);
  const rows = count(m!) ? number(m, ctx.pos) : size / number(n, ctx.pos);
  const cols = count(n) ? number(n, ctx.pos) : size / rows;
  return reshape(v!, rows, cols, ctx.pos);
}, 2, 3);
add('repmat', 'A, m, n', 'Lặp lại mảng theo hàng và cột', '[1 2], 2, 3', ([v, ...args], ctx) => {
  const [m, n] = dims(args, ctx);
  capacity(m, n, ctx.pos);
  const [r, c] = shape(v!);
  const rows = m * r, cols = n * c;
  return select(v!, Array.from({ length: capacity(rows, cols, ctx.pos) }, (_, i) =>
    Math.floor(i / rows) % c * r + i % rows % r), rows, cols);
}, 2, 3);

add('diag', 'A, k', 'Lấy đường chéo hoặc tạo ma trận từ một vector đường chéo', '[1 2 3]', ([v, k], ctx) => {
  const a = numeric(v, ctx.pos), offset = k ? number(k, ctx.pos) : 0;
  if (!Number.isSafeInteger(offset)) runtime('độ lệch đường chéo cần là số nguyên.', ctx.pos);
  const row = Math.max(0, -offset), col = Math.max(0, offset);
  if (a.rows === 1 || a.cols === 1) {
    const side = a.data.length + Math.abs(offset);
    const data = Array<number>(capacity(side, side, ctx.pos)).fill(0);
    const imag = a.imag && Array<number>(data.length).fill(0);
    a.data.forEach((x, i) => {
      const index = (col + i) * side + row + i;
      data[index] = x;
      if (imag) imag[index] = a.imag![i]!;
    });
    return num(data, side, side, imag);
  }
  const length = Math.max(0, Math.min(a.rows - row, a.cols - col));
  return select(a, Array.from({ length }, (_, i) => (col + i) * a.rows + row + i), length, 1);
}, 1, 2);
add('inv', 'A', 'Tính nghịch đảo của ma trận vuông', '[2 1; 1 2]', ([v], ctx) => {
  const a = numeric(v, ctx.pos);
  if (a.rows !== a.cols) runtime('inv cần ma trận vuông.', ctx.pos);
  if (a.data.length === 1) return binary('/', scalar(1), a, ctx.tick, ctx.pos);
  return solveLinear(a, eye(a.rows, a.cols, ctx.pos), ctx.tick, ctx.pos);
}, 1, 1);
add('det', 'A', 'Tính định thức của ma trận vuông', '[1 2; 3 4]', ([v], ctx) => {
  const a = real(v, ctx.pos);
  if (a.rows !== a.cols) runtime('det cần ma trận vuông.', ctx.pos);
  return scalar(eliminate(a, undefined, ctx.tick, 0).determinant);
}, 1, 1);
add('rank', 'A, tol', 'Tính hạng của ma trận', '[1 2; 2 4]', ([v, tol], ctx) =>
  scalar(eliminate(real(v, ctx.pos), undefined, ctx.tick, tol && number(tol, ctx.pos)).rank), 1, 2);
add('rref', 'A', 'Đưa ma trận về dạng bậc thang rút gọn', '[1 2; 2 4]', ([v], ctx) =>
  eliminate(real(v, ctx.pos), undefined, ctx.tick).reduced, 1, 1);
add('trace', 'A', 'Tính tổng đường chéo chính', '[1 2; 3 4]', ([v], ctx) => {
  const a = numeric(v, ctx.pos);
  let r = 0, im = 0;
  for (let i = 0; i < Math.min(a.rows, a.cols); i++) {
    r += a.data[i * (a.rows + 1)]!;
    im += a.imag?.[i * (a.rows + 1)] ?? 0;
  }
  return num([r], 1, 1, im ? [im] : undefined);
}, 1, 1);
add('transpose', 'A', 'Đổi hàng và cột', '[1 2 3]', ([v]) => transpose(v!), 1, 1);
add('ctranspose', 'A', 'Chuyển vị và liên hợp phức', '[1 2i]', ([v]) => transpose(v!, true), 1, 1);

for (const [name, desc, defaultDim] of [
  ['flip', 'Đảo thứ tự phần tử theo một chiều', 0],
  ['flipud', 'Lật mảng theo chiều dọc', 1],
  ['fliplr', 'Lật mảng theo chiều ngang', 2],
] as const) {
  add(name, name === 'flip' ? 'A, dim' : 'A', desc, '[1 2; 3 4]', ([v, dim], ctx) => {
    const a = v!, [r, c] = shape(a);
    const d = defaultDim || dimension(a, dim, ctx);
    return select(a, Array.from({ length: count(a) }, (_, i) => {
      const row = i % r, col = Math.floor(i / r);
      return (d === 2 ? c - col - 1 : col) * r + (d === 1 ? r - row - 1 : row);
    }), r, c);
  }, 1, name === 'flip' ? 2 : 1);
}

function spectralNorm(a: Numeric, ctx: BuiltinContext): number {
  const at = transpose(a, true) as Numeric;
  let best = 0;
  for (let start = 0; start < Math.min(a.cols, 4); start++) {
    let v = Array.from({ length: a.cols }, (_, i) => start === 0 ? Math.sin(i + 1) : Number(i === start - 1));
    let old = 0;
    for (let iter = 0; iter < 100; iter++) {
      const w = matmul(a, num(v, a.cols, 1), ctx.tick, ctx.pos);
      const next = matmul(at, w, ctx.tick, ctx.pos);
      const scale = next.data.reduce((h, x) => Math.hypot(h, x), 0);
      if (!scale) break;
      v = next.data.map(x => x / scale);
      best = Math.max(best, Math.sqrt(scale));
      if (Math.abs(scale - old) <= scale * 1e-13) break;
      old = scale;
    }
  }
  return best;
}
add('norm', 'A, p', 'Tính chuẩn của vector hoặc ma trận', '[3 4]', ([v, p], ctx) => {
  const a = numeric(v, ctx.pos);
  const order = p?.type === 'char' ? string(p, ctx.pos) : p ? number(p, ctx.pos) : 2;
  const vector = a.rows === 1 || a.cols === 1;
  if (order === 'fro' || vector && order === 2) {
    return scalar(a.data.reduce((acc, x, i) => Math.hypot(acc, x, a.imag?.[i] ?? 0), 0));
  }
  if (vector) {
    const values = a.data.map((x, i) => Math.hypot(x, a.imag?.[i] ?? 0));
    if (order === Infinity || order === -Infinity) return scalar(values.reduce(order > 0 ? (m, x) => Math.max(m, x) : (m, x) => Math.min(m, x), order > 0 ? 0 : Infinity));
    if (typeof order === 'number' && order > 0) return scalar(values.reduce((acc, x) => acc + x ** order, 0) ** (1 / order));
  } else if (order === 1 || order === Infinity) {
    const { groups, size, ix } = slices(a, order === 1 ? 1 : 2);
    let max = 0;
    for (let g = 0; g < groups; g++) {
      let total = 0;
      for (let i = 0; i < size; i++) total += Math.hypot(a.data[ix(g, i)]!, a.imag?.[ix(g, i)] ?? 0);
      max = Math.max(max, total);
    }
    return scalar(max);
  } else if (order === 2 && !a.imag?.some(Boolean)) return scalar(spectralNorm(a, ctx));
  runtime('chọn chuẩn phù hợp với kiểu và kích thước mảng.', ctx.pos);
}, 1, 2);
add('dot', 'A, B, dim', 'Tính tích vô hướng theo chiều được chọn', '[1 2 3], [4 5 6]', ([v, w, d], ctx) => {
  let a = numeric(v, ctx.pos), b = numeric(w, ctx.pos);
  if (!d && shape(a).includes(1) && shape(b).includes(1)) {
    a = num(a.data, 1, a.data.length, a.imag);
    b = num(b.data, 1, b.data.length, b.imag);
  }
  if (a.rows !== b.rows || a.cols !== b.cols) runtime('dot cần hai mảng cùng kích thước.', ctx.pos, 'dimension-mismatch');
  const product = binary('.*', { ...a, imag: a.imag?.map(x => -x) }, b, ctx.tick, ctx.pos);
  return entries.sum!.run(d ? [product, d] : [product], ctx);
}, 2, 3);
add('cross', 'A, B, dim', 'Tính tích có hướng theo chiều có 3 phần tử', '[1 0 0], [0 1 0]', ([v, w, d], ctx) => {
  const a = real(v, ctx.pos), b = real(w, ctx.pos);
  if (!d && a.data.length === 3 && b.data.length === 3) {
    const [x, y, z] = a.data as [number, number, number], [p, q, r] = b.data as [number, number, number];
    return num([y * r - z * q, z * p - x * r, x * q - y * p], a.rows, a.cols);
  }
  const dim = d ? dimension(a, d, ctx) : a.rows === 3 ? 1 : 2;
  const { groups, size, ix } = slices(a, dim);
  if (a.rows !== b.rows || a.cols !== b.cols || size !== 3) runtime('cross cần hai mảng cùng cỡ và chiều tính bằng 3.', ctx.pos, 'dimension-mismatch');
  const data = Array<number>(a.data.length);
  for (let g = 0; g < groups; g++) for (let i = 0; i < 3; i++) {
    const j = ix(g, (i + 1) % 3), k = ix(g, (i + 2) % 3);
    data[ix(g, i)] = a.data[j]! * b.data[k]! - a.data[k]! * b.data[j]!;
  }
  return num(data, a.rows, a.cols);
}, 2, 3);
add('kron', 'A, B', 'Tính tích Kronecker của hai ma trận', '[1 2], eye(2)', ([v, w], ctx) => {
  const a = numeric(v, ctx.pos), b = numeric(w, ctx.pos);
  const rows = a.rows * b.rows, cols = a.cols * b.cols;
  const data = Array<number>(capacity(rows, cols, ctx.pos));
  const imag = (a.imag || b.imag) && Array<number>(data.length).fill(0);
  for (let i = 0; i < data.length; i++) {
    if (i % 1024 === 0) ctx.tick();
    const r = i % rows, c = Math.floor(i / rows);
    const ai = Math.floor(c / b.cols) * a.rows + Math.floor(r / b.rows), bi = c % b.cols * b.rows + r % b.rows;
    const x = a.data[ai]!, y = a.imag?.[ai] ?? 0, p = b.data[bi]!, q = b.imag?.[bi] ?? 0;
    data[i] = imag ? x * p - y * q : x * p;
    if (imag) imag[i] = x * q + y * p;
  }
  return num(data, rows, cols, imag);
}, 2, 2);

add('unique', 'A, order', 'Lọc các giá trị khác nhau và trả về các chỉ số tương ứng', '[3 1 3 2]', ([v, order], ctx) => {
  const a = real(v, ctx.pos), direction = order ? string(order, ctx.pos) : 'sorted';
  if (!['sorted', 'stable'].includes(direction)) runtime('unique hỗ trợ thứ tự sorted hoặc stable.', ctx.pos);
  const entries = new Map<number, number>();
  a.data.forEach((x, i) => { if (!entries.has(x)) entries.set(x, i); });
  const first = [...entries];
  if (direction === 'sorted') first.sort(([x], [y]) => x - y || Number(Number.isNaN(x)) - Number(Number.isNaN(y)));
  const row = a.rows === 1, r = row ? 1 : first.length, c = row ? first.length : 1;
  const output = num(first.map(([x]) => x), r, c);
  if (ctx.nargout < 2) return output;
  const mapping = new Map(first.map(([x], i) => [x, i + 1]));
  return [output, num(first.map(([, i]) => i + 1), first.length, 1), num(a.data.map(x => mapping.get(x)!), a.data.length, 1)];
}, 1, 2);
