import { runtime } from '../errors';
import type { MValue, SourcePos } from '../types';
import { capacity, logical, num, numeric, transpose, type Numeric, type Tick } from '../values';
import { complexAt, divide, eye, matmul, multiply, power, solveLinear, type Complex } from './linalg';

export function broadcast(a: Numeric, b: Numeric, pos: SourcePos): {
  rows: number; cols: number; size: number; indices: (i: number) => [number, number];
} {
  if ((a.rows !== b.rows && a.rows !== 1 && b.rows !== 1) || (a.cols !== b.cols && a.cols !== 1 && b.cols !== 1)) {
    runtime(`kích thước ${a.rows}×${a.cols} và ${b.rows}×${b.cols} không tương thích.`, pos, 'dimension-mismatch');
  }
  const rows = a.rows === 1 ? b.rows : a.rows;
  const cols = a.cols === 1 ? b.cols : a.cols;
  const same = a.rows === b.rows && a.cols === b.cols;
  const indices = (i: number): [number, number] => {
    if (same) return [i, i];
    const col = Math.floor(i / rows);
    const row = i % rows;
    return [(a.cols === 1 ? 0 : col) * a.rows + (a.rows === 1 ? 0 : row),
      (b.cols === 1 ? 0 : col) * b.rows + (b.rows === 1 ? 0 : row)];
  };
  return { rows, cols, size: capacity(rows, cols, pos), indices };
}

const comparisons: Record<string, (a: Complex, b: Complex) => boolean> = {
  '==': ([a, b], [c, d]) => a === c && b === d,
  '~=': ([a, b], [c, d]) => a !== c || b !== d,
  '<': ([a], [b]) => a < b, '>': ([a], [b]) => a > b,
  '<=': ([a], [b]) => a <= b, '>=': ([a], [b]) => a >= b,
  '&': ([a, b], [c, d]) => (a !== 0 || b !== 0) && (c !== 0 || d !== 0),
  '|': ([a, b], [c, d]) => a !== 0 || b !== 0 || c !== 0 || d !== 0,
};

const arithmetic: Record<string, (a: Complex, b: Complex) => Complex> = {
  '+': ([a, b], [c, d]) => [a + c, b + d],
  '-': ([a, b], [c, d]) => [a - c, b - d],
  '*': multiply, '.*': multiply, '/': divide, './': divide,
  '\\': (a, b) => divide(b, a), '.\\': (a, b) => divide(b, a),
  '^': power, '.^': power,
};

export function unary(op: string, value: MValue, pos: SourcePos): MValue {
  const a = numeric(value, pos);
  if (op === '~') return logical(a.data.map((x, i) => x === 0 && !(a.imag?.[i] ?? 0)), a.rows, a.cols);
  if (op === '+') return a;
  return num(a.data.map(x => -x), a.rows, a.cols, a.imag?.map(x => -x));
}

export function binary(op: string, left: MValue, right: MValue, tick: Tick, pos: SourcePos, expression?: string): MValue {
  const a = numeric(left, pos);
  const b = numeric(right, pos);
  if (op === '*' && a.data.length !== 1 && b.data.length !== 1) return matmul(a, b, tick, pos, expression);
  if (op === '\\' && a.data.length !== 1) return solveLinear(a, b, tick, pos);
  if (op === '/' && b.data.length !== 1) {
    return transpose(solveLinear(transpose(b) as Numeric, transpose(a) as Numeric, tick, pos)) as Numeric;
  }
  if (op === '^' && (a.data.length !== 1 || b.data.length !== 1)) {
    const exponent = b.data[0]!;
    if (a.rows !== a.cols || b.data.length !== 1 || !Number.isSafeInteger(exponent) || b.imag) {
      runtime('lũy thừa ma trận cần ma trận vuông và số mũ nguyên. Dùng `.^` để tính từng phần tử.', pos, 'dot-operator');
    }
    let result = eye(a.rows, a.cols, pos);
    let factor = exponent >= 0 ? a : solveLinear(a, result, tick, pos);
    for (let n = Math.abs(exponent); n > 0; n = Math.floor(n / 2)) {
      if (n % 2) result = matmul(result, factor, tick, pos);
      if (n > 1) factor = matmul(factor, factor, tick, pos);
    }
    return result;
  }
  const { rows, cols, size, indices } = broadcast(a, b, pos);
  const compare = comparisons[op];
  if (compare) {
    if (['<', '>', '<=', '>='].includes(op) && (a.imag?.some(Boolean) || b.imag?.some(Boolean))) {
      runtime('chỉ so sánh thứ tự trên số thực.', pos);
    }
    return logical(Array.from({ length: size }, (_, i) => {
      if (i % 1024 === 0) tick();
      const [x, y] = indices(i);
      return compare(complexAt(a, x), complexAt(b, y));
    }), rows, cols);
  }
  const operation = arithmetic[op];
  if (!operation) runtime(`toán tử \`${op}\` chưa được hỗ trợ.`, pos);
  const data = Array<number>(size);
  let imag: number[] | undefined;
  for (let i = 0; i < size; i++) {
    if (i % 1024 === 0) tick();
    const [x, y] = indices(i);
    const [re, im] = operation(complexAt(a, x), complexAt(b, y));
    data[i] = re;
    if (im !== 0) (imag ??= Array<number>(size).fill(0))[i] = im;
  }
  return num(data, rows, cols, imag);
}

