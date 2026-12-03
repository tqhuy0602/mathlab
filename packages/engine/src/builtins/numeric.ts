import { runtime } from '../errors';
import { symbolicOperation } from '../symbolic';
import type { MValue } from '../types';
import { capacity, char, num, number, numeric, real, scalar, string, struct } from '../values';
import { divide, multiply, type Complex } from './linalg';
import { registrar, type BuiltinContext } from './registry';

const { entries, add } = registrar('numeric');
export { entries as numericBuiltins };

function quadrature(f: (x: number) => number, a: number, b: number, abs: number, rel: number, ctx: BuiltinContext): number {
  if (a === b) return 0;
  if (a > b) return -quadrature(f, b, a, abs, rel, ctx);
  if (Number.isNaN(a) || Number.isNaN(b)) runtime('cận tích phân cần là số hợp lệ.', ctx.pos);
  let evaluate = f;
  if (!Number.isFinite(a) && !Number.isFinite(b)) {
    evaluate = t => { const angle = Math.PI * (t - 0.5); return f(Math.tan(angle)) * Math.PI / Math.cos(angle) ** 2; };
    a = 0; b = 1;
  } else if (!Number.isFinite(b)) {
    const from = a;
    evaluate = t => f(from + t / (1 - t)) / (1 - t) ** 2;
    a = 0; b = 1;
  } else if (!Number.isFinite(a)) {
    const to = b;
    evaluate = t => f(to - t / (1 - t)) / (1 - t) ** 2;
    a = 0; b = 1;
  }
  const nodes = [0.1834346424956498, 0.525532409916329, 0.7966664774136267, 0.9602898564975363];
  const weights = [0.362683783378362, 0.3137066458778873, 0.2223810344533745, 0.1012285362903763];
  const integrate = (left: number, right: number) => {
    const half = (right - left) / 2, center = left + half;
    return half * nodes.reduce((sum, n, i) =>
      sum + weights[i]! * (evaluate(center - half * n) + evaluate(center + half * n)), 0);
  };
  const refine = (l: number, r: number, estimate: number, tolerance: number, depth: number): number => {
    ctx.tick();
    const mid = l + (r - l) / 2;
    const left = integrate(l, mid), right = integrate(mid, r), total = left + right;
    if (!Number.isFinite(total)) runtime('tích phân gặp giá trị không hữu hạn. Kiểm tra hàm và cận.', ctx.pos);
    if (Math.abs(total - estimate) <= Math.max(tolerance, rel * Math.abs(total))) return total;
    if (depth === 0 || mid === l || mid === r) runtime('tích phân chưa hội tụ với dung sai đã chọn.', ctx.pos);
    return refine(l, mid, left, tolerance / 2, depth - 1) + refine(mid, r, right, tolerance / 2, depth - 1);
  };
  return refine(a, b, integrate(a, b), abs, 22);
}

function tolerances(args: MValue[], ctx: BuiltinContext): [number, number] {
  let absolute = 1e-10, relative = 1e-7;
  if (args.length % 2) runtime('tùy chọn tích phân cần cặp tên và giá trị.', ctx.pos);
  for (let i = 0; i < args.length; i += 2) {
    const key = string(args[i], ctx.pos).toLowerCase(), value = number(args[i + 1], ctx.pos);
    if (!(value >= 0 && Number.isFinite(value))) runtime('dung sai cần là số hữu hạn không âm.', ctx.pos);
    if (key === 'abstol') absolute = value;
    else if (key === 'reltol') relative = value;
    else runtime(`chưa hỗ trợ tùy chọn tích phân \`${key}\`.`, ctx.pos);
  }
  return [absolute, relative];
}
const get = (f: MValue, x: number[], ctx: BuiltinContext) => number(ctx.invoke(f, x.map(scalar)), ctx.pos);

add('integral', 'fun, a, b', 'Tính tích phân xác định một biến bằng phương pháp cầu phương thích nghi', '@(x) x.^2, 0, 1',
  ([f, a, b, ...args], ctx) => scalar(quadrature(x => get(f!, [x], ctx), number(a, ctx.pos), number(b, ctx.pos), ...tolerances(args, ctx), ctx)), 3);
add('integral2', 'fun, xmin, xmax, ymin, ymax', 'Tính tích phân hai lớp với cận y là số hoặc hàm của x',
  '@(x,y) x+y, 0, 1, 0, 1', ([f, a, b, low, high, ...args], ctx) => {
    const [absolute, relative] = tolerances(args, ctx);
    const bound = (v: MValue, x: number) => v.type === 'function_handle' ? get(v, [x], ctx) : number(v, ctx.pos);
    const inner = (x: number) => quadrature(y => get(f!, [x, y], ctx), bound(low!, x), bound(high!, x), absolute / 4, relative / 4, ctx);
    return scalar(quadrature(inner, number(a, ctx.pos), number(b, ctx.pos), absolute, relative, ctx));
  }, 5);

add('trapz', 'X, Y, dim', 'Tích phân dữ liệu theo quy tắc hình thang', '[0 1 2], [0 1 4]', (args, ctx) => {
  const paired = args.length > 1 && !(args.length === 2 && args[1]?.type === 'double' && args[1].data.length === 1);
  const a = numeric(args[paired ? 1 : 0], ctx.pos);
  const dimArg = args[paired ? 2 : 1], dim = dimArg ? number(dimArg, ctx.pos) : a.rows === 1 ? 2 : 1;
  if (!Number.isSafeInteger(dim) || dim < 1) runtime('chiều tích phân cần là số nguyên dương.', ctx.pos);
  const x = paired ? real(args[0], ctx.pos).data : undefined;
  const size = dim === 1 ? a.rows : dim === 2 ? a.cols : 1;
  const rows = dim === 1 ? 1 : a.rows, cols = dim === 2 ? 1 : a.cols;
  if (x && x.length !== 1 && x.length !== size) runtime('tọa độ X cần khớp chiều tích phân của Y.', ctx.pos, 'dimension-mismatch');
  const data = Array<number>(capacity(rows, cols, ctx.pos)).fill(0);
  const ix = (g: number, i: number) => dim === 1 ? g * a.rows + i : dim === 2 ? g + i * a.rows : g;
  const im = a.imag && data.slice();
  for (let g = 0; g < data.length; g++) {
    for (let i = 1; i < size; i++) {
      if ((g * size + i) % 1024 === 0) ctx.tick();
      const l = ix(g, i - 1), r = ix(g, i);
      const dx = x?.length === 1 ? x[0]! : x ? x[i]! - x[i - 1]! : 1;
      data[g] = data[g]! + (a.data[l]! + a.data[r]!) * dx / 2;
      if (im) im[g] = im[g]! + (a.imag![l]! + a.imag![r]!) * dx / 2;
    }
  }
  return num(data, rows, cols, im);
}, 1, 3);

add('polyfit', 'x, y, n', 'Khớp đa thức bậc n theo bình phương tối thiểu', '0:3, [1 3 5 7], 1', ([x, y, n], ctx) => {
  const X = real(x, ctx.pos).data, Y = real(y, ctx.pos).data, degree = number(n, ctx.pos);
  const count = X.length, terms = degree + 1;
  if (!Number.isSafeInteger(degree) || degree < 0 || terms > count || count !== Y.length) {
    runtime('polyfit cần các cặp x, y cùng số phần tử và bậc nhỏ hơn số điểm.', ctx.pos);
  }
  capacity(count, terms, ctx.pos);
  capacity(terms, terms, ctx.pos);
  const center = ctx.nargout > 2 ? X.reduce((s, v) => s + v, 0) / count : 0;
  const sigma = ctx.nargout > 2 ? Math.sqrt(X.reduce((s, v) => s + (v - center) ** 2, 0) / Math.max(1, count - 1)) || 1 : 1;
  const bases = Array.from({ length: terms }, (_, i) => X.map(x => ((x - center) / sigma) ** (degree - i)));
  const R = Array<number>(terms * terms).fill(0);
  const projected = Array<number>(terms);
  const dot = (a: number[], b: number[]) => {
    ctx.tick(Math.max(1, Math.ceil(a.length / 64)));
    return a.reduce((s, x, i) => s + x * b[i]!, 0);
  };
  for (let col = 0; col < terms; col++) {
    const v = bases[col]!;
    for (let pass = 0; pass < 2; pass++) for (let row = 0; row < col; row++) {
      const q = bases[row]!, coefficient = dot(q, v);
      R[col * terms + row] = R[col * terms + row]! + coefficient;
      for (let j = 0; j < count; j++) v[j] = v[j]! - coefficient * q[j]!;
    }
    const scale = Math.sqrt(dot(v, v));
    if (!(scale > Number.EPSILON)) runtime('các điểm x không đủ độc lập để khớp bậc đa thức đã chọn.', ctx.pos);
    R[col * terms + col] = scale;
    for (let j = 0; j < count; j++) v[j] = v[j]! / scale;
    projected[col] = dot(v, Y);
  }
  const coefficients = projected.slice();
  for (let row = terms - 1; row >= 0; row--) {
    for (let col = row + 1; col < terms; col++) coefficients[row] = coefficients[row]! - R[col * terms + row]! * coefficients[col]!;
    coefficients[row] = coefficients[row]! / R[row * terms + row]!;
  }
  const p = num(coefficients);
  if (ctx.nargout <= 1) return p;
  const residual = Math.sqrt(Y.reduce((s, y, i) => s + (y - horner(coefficients, (X[i]! - center) / sigma)) ** 2, 0));
  return [p, struct({ R: num(R, terms, terms), df: scalar(count - terms), normr: scalar(residual) }), num([center, sigma])];
}, 3, 3);

function horner(p: number[], x: number): number {
  return p.reduce((y, a) => y * x + a, 0);
}
add('polyval', 'p, X, S, mu', 'Tính giá trị đa thức tại từng phần tử của X', '[2 1], 0:3', ([p, v, stats, mu], ctx) => {
  const coefficients = numeric(p, ctx.pos), a = numeric(v, ctx.pos);
  const scale = mu ? real(mu, ctx.pos).data : [0, 1];
  if (scale.length !== 2 || !scale[1]) runtime('mu cần chứa giá trị trung tâm và hệ số chuẩn hóa khác 0.', ctx.pos);
  const points = a.data.map(x => (x - scale[0]!) / scale[1]!);
  const data = Array<number>(a.data.length);
  const im = (a.imag || coefficients.imag) && Array<number>(a.data.length);
  for (let i = 0; i < data.length; i++) {
    ctx.tick(Math.max(1, Math.ceil(coefficients.data.length / 64)));
    if (!im) data[i] = horner(coefficients.data, points[i]!);
    else {
      let re = 0, imaginary = 0;
      const z: Complex = [points[i]!, (a.imag?.[i] ?? 0) / scale[1]!];
      for (let j = 0; j < coefficients.data.length; j++) {
        [re, imaginary] = multiply([re, imaginary], z);
        re += coefficients.data[j]!;
        imaginary += coefficients.imag?.[j] ?? 0;
      }
      data[i] = re; im[i] = imaginary;
    }
  }
  const result = num(data, a.rows, a.cols, im);
  if (ctx.nargout <= 1) return result;
  if (stats?.type !== 'struct' || !stats.fields.R || !stats.fields.df || !stats.fields.normr || im) {
    runtime('đầu ra thứ hai của polyval cần thông tin sai số thực từ polyfit.', ctx.pos);
  }
  const R = real(stats.fields.R, ctx.pos), df = number(stats.fields.df, ctx.pos), norm = number(stats.fields.normr, ctx.pos);
  const delta = points.map(x => {
    const w = Array<number>(R.rows);
    for (let r = 0; r < R.rows; r++) {
      let y = x ** (R.rows - 1 - r);
      for (let c = 0; c < r; c++) y -= R.data[r * R.rows + c]! * w[c]!;
      w[r] = y / R.data[r * R.rows + r]!;
    }
    return df > 0 ? norm / Math.sqrt(df) * Math.sqrt(1 + w.reduce((sum, y) => sum + y * y, 0)) : Infinity;
  });
  return [result, num(delta, a.rows, a.cols)];
}, 2, 4);

add('roots', 'p', 'Tìm nghiệm thực và phức của đa thức có hệ số thực', '[1 0 -4]', ([v], ctx) => {
  const raw = real(v, ctx.pos).data;
  const start = raw.findIndex(x => x !== 0);
  if (start < 0 || !raw.every(Number.isFinite)) {
    if (!raw.every(Number.isFinite)) runtime('hệ số đa thức cần hữu hạn.', ctx.pos);
    return num([], 0, 1);
  }
  const p = raw.slice(start).map(x => x / raw[start]!);
  const zero: Complex[] = [];
  while (p.length > 1 && p.at(-1) === 0) { p.pop(); zero.push([0, 0]); }
  const degree = p.length - 1;
  const result = (roots: Complex[]) => {
    const all = [...roots, ...zero];
    const imag = all.map(z => z[1]);
    return num(all.map(z => z[0]), all.length, 1, imag.some(Boolean) ? imag : undefined);
  };
  if (degree < 2) return result(degree ? [[-p[1]!, 0]] : []);
  if (degree === 2) {
    const b = p[1]!, c = p[2]!, d = b * b - 4 * c;
    if (d < 0) return result([[-b / 2, Math.sqrt(-d) / 2], [-b / 2, -Math.sqrt(-d) / 2]]);
    const q = -0.5 * (b + (b < 0 ? -1 : 1) * Math.sqrt(d));
    return result([[q, 0], [q ? c / q : 0, 0]]);
  }
  const radius = 2 * p.slice(1).reduce((bound, x, i) => Math.max(bound, Math.abs(x) ** (1 / (i + 1))), 0);
  if (!Number.isFinite(radius)) runtime('cần giảm độ lớn tương đối của hệ số đa thức.', ctx.pos);
  const coefficients = p.map((value, i) => value / radius ** i);
  const tail = coefficients.slice(1);
  let guesses: Complex[] = Array.from({ length: degree }, (_, k) => {
    const theta = 2 * Math.PI * (k + 0.31) / degree;
    return [Math.cos(theta), Math.sin(theta)];
  });
  for (let iteration = 0; iteration < 500; iteration++) {
    let error = 0;
    guesses = guesses.map(([x, y], i): Complex => {
      ctx.tick(Math.max(1, Math.ceil(degree / 16)));
      const z: Complex = [x, y];
      let poly: Complex = [1, 0], derivative: Complex = [0, 0];
      for (const a of tail) {
        derivative = multiply(derivative, z);
        derivative[0] += poly[0]; derivative[1] += poly[1];
        poly = multiply(poly, z);
        poly[0] += a;
      }
      if (Math.hypot(...poly) === 0) return z;
      const correction = divide(poly, derivative);
      let sum: Complex = [0, 0];
      guesses.forEach(([a, b], j) => {
        if (j === i) return;
        const term = divide([1, 0], [x - a, y - b]);
        sum = [sum[0] + term[0], sum[1] + term[1]];
      });
      const product = multiply(correction, sum);
      const shift = divide(correction, [1 - product[0], -product[1]]);
      error = Math.max(error, Math.hypot(...shift));
      return [x - shift[0], y - shift[1]];
    });
    if (error <= 1e-13) break;
  }
  return result(guesses.map(([x, y]) => [x * radius, Math.abs(y) < 1e-12 ? 0 : y * radius]));
}, 1, 1);

add('fzero', 'fun, x0', 'Tìm một nghiệm thực của hàm vô hướng', '@(x) cos(x)-x, [0 1]', ([f, initial], ctx) => {
  const pair = real(initial, ctx.pos).data;
  if (![1, 2].includes(pair.length) || !pair.every(Number.isFinite)) runtime('fzero cần một điểm bắt đầu hoặc hai cận hữu hạn.', ctx.pos);
  let a = pair[0]!, b = pair.at(-1)!;
  const evaluate = (x: number) => get(f!, [x], ctx);
  let fa = evaluate(a), fb = pair.length === 2 ? evaluate(b) : fa;
  const opposite = (x: number, y: number) => Math.sign(x) !== Math.sign(y) && Number.isFinite(x) && Number.isFinite(y);
  if (pair.length === 1 && fa !== 0) {
    const center = a, scale = Math.max(1, Math.abs(a));
    for (let i = 0; i < 55; i++) {
      const d = scale * 0.01 * 1.6 ** i;
      const left = center - d, right = center + d, fl = evaluate(left), fr = evaluate(right);
      if (fl === 0 || opposite(fl, fa)) { a = left; fa = fl; break; }
      if (fr === 0 || opposite(fa, fr)) { b = right; fb = fr; break; }
      if (opposite(fl, fr)) { a = left; fa = fl; b = right; fb = fr; break; }
    }
  }
  if (fa !== 0 && fb !== 0 && !opposite(fa, fb)) runtime('fzero cần khoảng mà giá trị hàm đổi dấu.', ctx.pos);
  let iterations = 0;
  while (fa !== 0 && fb !== 0 && iterations++ < 200 && Math.abs(b - a) > 4 * Number.EPSILON * Math.max(1, Math.abs(a), Math.abs(b))) {
    ctx.tick();
    const mid = a / 2 + b / 2, fm = evaluate(mid);
    if (!Number.isFinite(fm)) runtime('fzero gặp giá trị hàm không hữu hạn trong khoảng tìm nghiệm.', ctx.pos);
    if (fm === 0 || opposite(fa, fm)) { b = mid; fb = fm; }
    else { a = mid; fa = fm; }
  }
  const left = Math.abs(fa) <= Math.abs(fb), root = scalar(left ? a : b), residual = scalar(left ? fa : fb);
  return ctx.nargout <= 1 ? root : [root, residual, scalar(1), struct({ iterations: scalar(iterations), algorithm: char('chia đôi khoảng') })];
}, 2, 2);

add('diff', 'A, n, dim', 'Tính sai phân số hoặc đạo hàm symbolic', '[1 4 9 16]', ([v, n, d], ctx) => {
  if (v?.type === 'sym') return symbolicOperation('diff', [v, ...[n, d].filter((x): x is MValue => x !== undefined)], ctx.tick, ctx.pos) as MValue;
  let a = numeric(v, ctx.pos);
  const order = n ? number(n, ctx.pos) : 1;
  let dim = d ? number(d, ctx.pos) : a.rows === 1 ? 2 : 1;
  if (!Number.isSafeInteger(order) || order < 0 || !Number.isSafeInteger(dim) || dim < 1) runtime('bậc cần không âm và chiều cần là số nguyên dương.', ctx.pos);
  for (let k = 0; k < order; k++) {
    ctx.tick();
    if (!d && dim === 1 && a.rows === 1) dim = 2;
    if (dim > 2) return num([], 0, 0);
    const rows = dim === 1 ? Math.max(0, a.rows - 1) : a.rows;
    const cols = dim === 2 ? Math.max(0, a.cols - 1) : a.cols;
    if (!rows || !cols) return num([], rows, cols);
    const delta = (values: number[]) => Array.from({ length: rows * cols }, (_, i) => {
      if (i % 1024 === 0) ctx.tick();
      const j = Math.floor(i / rows) * a.rows + i % rows;
      return values[j + (dim === 1 ? 1 : a.rows)]! - values[j]!;
    });
    a = num(delta(a.data), rows, cols, a.imag && delta(a.imag));
  }
  return a;
}, 1, 3);
