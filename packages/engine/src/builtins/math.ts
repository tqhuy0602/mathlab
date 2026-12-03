import { runtime } from '../errors';
import { capacity, logical, num, number, numeric, real, scalar, type Numeric } from '../values';
import { broadcast } from './operators';
import { power } from './linalg';
import { registrar, type BuiltinContext } from './registry';

const { entries, add } = registrar('math');
export { entries as mathBuiltins };

const degrees = Math.PI / 180;
const unary: Record<string, [string, (x: number) => number]> = {
  abs: ['Tính giá trị tuyệt đối', Math.abs], sqrt: ['Tính căn bậc hai', Math.sqrt],
  exp: ['Tính hàm mũ cơ số e', Math.exp], log: ['Tính logarit tự nhiên', Math.log],
  log10: ['Tính logarit cơ số 10', Math.log10], log2: ['Tính logarit cơ số 2', Math.log2],
  sin: ['Tính sin theo radian', Math.sin], cos: ['Tính cos theo radian', Math.cos], tan: ['Tính tang theo radian', Math.tan],
  asin: ['Tính arcsin theo radian', Math.asin], acos: ['Tính arccos theo radian', Math.acos], atan: ['Tính arctang theo radian', Math.atan],
  sind: ['Tính sin theo độ', x => Math.sin(x * degrees)], cosd: ['Tính cos theo độ', x => Math.cos(x * degrees)],
  tand: ['Tính tang theo độ', x => Math.tan(x * degrees)], asind: ['Tính arcsin theo độ', x => Math.asin(x) / degrees],
  acosd: ['Tính arccos theo độ', x => Math.acos(x) / degrees], atand: ['Tính arctang theo độ', x => Math.atan(x) / degrees],
  sinh: ['Tính sin hyperbolic', Math.sinh], cosh: ['Tính cos hyperbolic', Math.cosh], tanh: ['Tính tang hyperbolic', Math.tanh],
  round: ['Làm tròn đến số nguyên gần nhất', x => Math.sign(x) * Math.round(Math.abs(x))],
  floor: ['Làm tròn về phía âm vô cực', Math.floor], ceil: ['Làm tròn về phía dương vô cực', Math.ceil],
  fix: ['Làm tròn về phía 0', Math.trunc], sign: ['Lấy dấu của từng phần tử', Math.sign],
  deg2rad: ['Đổi độ sang radian', x => x * degrees], rad2deg: ['Đổi radian sang độ', x => x / degrees],
};
for (const [name, [desc, fn]] of Object.entries(unary)) {
  add(name, name === 'round' ? 'X, n' : 'X', desc, ['asin', 'acos', 'asind', 'acosd'].includes(name) ? '0.5' : '2', ([x, n], ctx) => {
    if (name === 'sqrt' || name === 'abs' || name === 'exp' || name === 'log') {
      const a = numeric(x, ctx.pos);
      const data = Array<number>(a.data.length);
      let imag: number[] | undefined;
      for (let i = 0; i < a.data.length; i++) {
        if (i % 1024 === 0) ctx.tick();
        const re = a.data[i]!;
        const im = a.imag?.[i] ?? 0;
        let result = fn(re);
        let imaginary = 0;
        if (name === 'abs' && im) result = Math.hypot(re, im);
        if (name === 'sqrt' && (im || re < 0)) {
          [result, imaginary] = im ? power([re, im], [0.5, 0]) : [0, Math.sqrt(-re)];
        }
        if (name === 'exp' && im) { result *= Math.cos(im); imaginary = Math.exp(re) * Math.sin(im); }
        if (name === 'log' && (im || re < 0)) { result = Math.log(Math.hypot(re, im)); imaginary = Math.atan2(im, re); }
        data[i] = result;
        if (imaginary) (imag ??= Array<number>(data.length).fill(0))[i] = imaginary;
      }
      return num(data, a.rows, a.cols, imag);
    }
    const a = real(x, ctx.pos);
    const scale = n ? 10 ** number(n, ctx.pos) : 1;
    return num(a.data.map(v => fn(v * scale) / scale), a.rows, a.cols);
  }, 1, name === 'round' ? 2 : 1);
}

function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

const binary: Record<string, [string, (a: number, b: number) => number]> = {
  atan2: ['Tính góc phần tư của tọa độ Y và X', Math.atan2],
  atan2d: ['Tính góc phần tư theo độ', (a, b) => Math.atan2(a, b) / degrees],
  hypot: ['Tính độ dài cạnh huyền', Math.hypot],
  mod: ['Tính phần dư theo dấu số chia', (a, b) => b === 0 ? a : a - b * Math.floor(a / b)],
  rem: ['Tính phần dư theo dấu số bị chia', (a, b) => a % b],
  gcd: ['Tìm ước chung lớn nhất', gcd],
  lcm: ['Tìm bội chung nhỏ nhất', (a, b) => a && b ? Math.abs(a / gcd(a, b) * b) : 0],
};
for (const [name, [desc, fn]] of Object.entries(binary)) {
  add(name, 'A, B', desc, '12, 4', ([x, y], ctx) => {
    const a = real(x, ctx.pos);
    const b = real(y, ctx.pos);
    if (['gcd', 'lcm'].includes(name) && (!a.data.every(Number.isSafeInteger) || !b.data.every(Number.isSafeInteger))) {
      runtime(`\`${name}\` cần đối số nguyên.`, ctx.pos);
    }
    const { rows, cols, size, indices } = broadcast(a, b, ctx.pos);
    return num(Array.from({ length: size }, (_, i) => {
      if (i % 1024 === 0) ctx.tick();
      const [l, r] = indices(i);
      return fn(a.data[l]!, b.data[r]!);
    }), rows, cols);
  }, 2, 2);
}

function whole(value: number, ctx: BuiltinContext): number {
  if (!Number.isSafeInteger(value) || value < 0) runtime('đối số cần là số nguyên không âm.', ctx.pos);
  return value;
}

add('factorial', 'N', 'Tính giai thừa của số nguyên không âm', '5', ([v], ctx) => {
  const a = real(v, ctx.pos);
  return num(a.data.map((x, i) => {
    if (i % 1024 === 0) ctx.tick();
    whole(x, ctx);
    if (x > 170) return Infinity;
    let result = 1;
    for (let k = 2; k <= x; k++) result *= k;
    return result;
  }), a.rows, a.cols);
}, 1, 1);

add('nchoosek', 'N, K', 'Tính số hoặc liệt kê các tổ hợp chập K', '5, 2', ([v, k], ctx) => {
  const a = real(v, ctx.pos);
  const take = whole(number(k, ctx.pos), ctx);
  const n = a.data.length === 1 ? whole(a.data[0]!, ctx) : a.data.length;
  if (take > n) runtime('K cần nhỏ hơn hoặc bằng số phần tử được chọn.', ctx.pos);
  let combinations = 1;
  for (let i = 1; i <= Math.min(take, n - take); i++) {
    ctx.tick();
    combinations *= (n - i + 1) / i;
    if (!Number.isFinite(combinations)) break;
  }
  if (a.data.length === 1) return scalar(Math.round(combinations));
  const rows = Math.round(combinations);
  const data = Array<number>(capacity(rows, take, ctx.pos));
  const indices = Array.from({ length: take }, (_, i) => i);
  for (let row = 0; row < rows; row++) {
    ctx.tick();
    indices.forEach((index, col) => { data[col * rows + row] = a.data[index]!; });
    let i = take - 1;
    while (i >= 0 && indices[i] === n - take + i) i--;
    if (i >= 0) {
      indices[i]!++;
      for (let j = i + 1; j < take; j++) indices[j] = indices[j - 1]! + 1;
    }
  }
  return num(data, rows, take);
}, 2, 2);

add('isprime', 'N', 'Kiểm tra số nguyên tố', '[2 4 7]', ([v], ctx) => {
  const a = real(v, ctx.pos);
  return logical(a.data.map((n, i) => {
    if (i % 1024 === 0) ctx.tick();
    whole(n, ctx);
    if (n <= 2 || n % 2 === 0) return n === 2;
    for (let k = 3; k * k <= n; k += 2) {
      if (k % 1024 === 3) ctx.tick(512);
      if (n % k === 0) return false;
    }
    return true;
  }), a.rows, a.cols);
}, 1, 1);

add('primes', 'N', 'Liệt kê số nguyên tố không vượt quá N', '20', ([v], ctx) => {
  const n = whole(Math.floor(number(v, ctx.pos)), ctx);
  const composite = new Uint8Array(capacity(1, n + 1, ctx.pos));
  const result = [];
  for (let i = 2; i <= n; i++) {
    if (i % 1024 === 0) ctx.tick();
    if (composite[i]) continue;
    result.push(i);
    if (i * i <= n) for (let j = i * i; j <= n; j += i) composite[j] = 1;
  }
  return num(result);
}, 1, 1);

const complexParts: Record<string, [string, (a: Numeric, i: number) => number]> = {
  real: ['Lấy phần thực', (a, i) => a.data[i]!],
  imag: ['Lấy phần ảo', (a, i) => a.imag?.[i] ?? 0],
  angle: ['Lấy góc pha theo radian', (a, i) => Math.atan2(a.imag?.[i] ?? 0, a.data[i]!)],
};
for (const [name, [desc, fn]] of Object.entries(complexParts)) {
  add(name, 'Z', desc, '2+3i', ([v], ctx) => {
    const a = numeric(v, ctx.pos);
    return num(a.data.map((_, i) => fn(a, i)), a.rows, a.cols);
  }, 1, 1);
}
add('conj', 'Z', 'Lấy liên hợp phức', '2+3i', ([v], ctx) => {
  const a = numeric(v, ctx.pos);
  return num(a.data, a.rows, a.cols, a.imag?.map(x => -x));
}, 1, 1);
add('complex', 'A, B', 'Tạo số phức từ phần thực và phần ảo', '2, 3', ([a, b], ctx) => {
  const x = real(a, ctx.pos);
  if (!b) return x;
  const y = real(b, ctx.pos);
  const { rows, cols, size, indices } = broadcast(x, y, ctx.pos);
  return num(Array.from({ length: size }, (_, i) => x.data[indices(i)[0]]!), rows, cols,
    Array.from({ length: size }, (_, i) => y.data[indices(i)[1]]!));
}, 1, 2);
