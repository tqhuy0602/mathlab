import { runtime } from '../errors';
import type { SourcePos } from '../types';
import { capacity, num, type Numeric, type Tick } from '../values';

export type Complex = [number, number];
export const complexAt = (a: Numeric, i: number): Complex => [a.data[i]!, a.imag?.[i] ?? 0];
export function multiply([a, b]: Complex, [c, d]: Complex): Complex {
  if (b === 0 && d === 0) return [a * c, 0];
  if (d === 0) return [a * c, b * c];
  if (b === 0) return [a * c, a * d];
  return [a * c - b * d, a * d + b * c];
}
export function divide([a, b]: Complex, [c, d]: Complex): Complex {
  if (d === 0) return [a / c, b === 0 ? 0 : b / c];
  if (Math.abs(c) >= Math.abs(d)) {
    const ratio = d / c, norm = 1 + ratio * ratio;
    return [(a / c + b / c * ratio) / norm, (b / c - a / c * ratio) / norm];
  }
  const ratio = c / d, norm = 1 + ratio * ratio;
  return [(a / d * ratio + b / d) / norm, (b / d * ratio - a / d) / norm];
}

export function power([a, b]: Complex, [c, d]: Complex): Complex {
  if (b === 0 && d === 0 && (a >= 0 || Number.isInteger(c))) return [a ** c, 0];
  const angle = Math.atan2(b, a);
  const log = Math.log(Math.hypot(a, b));
  const radius = Math.exp(c * log - d * angle);
  const phase = d * log + c * angle;
  return [radius * Math.cos(phase), radius * Math.sin(phase)];
}

export function eye(rows: number, cols: number, pos?: SourcePos): Numeric {
  const data = Array<number>(capacity(rows, cols, pos)).fill(0);
  for (let i = 0; i < Math.min(rows, cols); i++) data[i * rows + i] = 1;
  return num(data, rows, cols);
}

export function matmul(a: Numeric, b: Numeric, tick: Tick, pos: SourcePos, expression = 'A*B'): Numeric {
  if (a.cols !== b.rows) {
    const dotted = expression.replace('*', '.*');
    const detail = `\`${expression}\` nhân ma trận ${a.rows}×${a.cols} với ${b.rows}×${b.cols} nên không khớp kích thước.`;
    runtime(`${detail} Muốn nhân từng phần tử thì dùng \`${dotted}\`.`, pos, 'dot-operator');
  }
  const data = Array<number>(capacity(a.rows, b.cols, pos)).fill(0);
  const imag = a.imag || b.imag ? Array<number>(data.length).fill(0) : undefined;
  for (let j = 0; j < b.cols; j++) {
    for (let k = 0; k < a.cols; k++) {
      if (k % 32 === 0) tick(Math.max(1, Math.ceil(a.rows * Math.min(32, a.cols - k) / 64)));
      const br = b.data[j * b.rows + k]!;
      const bi = b.imag?.[j * b.rows + k] ?? 0;
      for (let i = 0; i < a.rows; i++) {
        const index = j * a.rows + i;
        const ar = a.data[k * a.rows + i]!;
        const ai = a.imag?.[k * a.rows + i] ?? 0;
        data[index] = data[index]! + (imag ? ar * br - ai * bi : ar * br);
        if (imag) imag[index] = imag[index]! + ar * bi + ai * br;
      }
    }
  }
  return num(data, a.rows, b.cols, imag);
}

export function eliminate(a: Numeric, rhs: Numeric | undefined, tick: Tick, tolerance?: number): {
  rank: number; determinant: number; solution: Numeric; reduced: Numeric;
} {
  const rows = a.rows;
  const data = a.data.slice();
  const right = rhs?.data.slice() ?? [];
  let norm = 0;
  for (const value of data) norm = Math.max(norm, Math.abs(value));
  const tol = tolerance ?? norm * Math.max(a.rows, a.cols) * Number.EPSILON;
  let rank = 0;
  let determinant = 1;
  for (let col = 0; col < a.cols && rank < rows; col++) {
    tick(Math.max(1, Math.ceil(rows / 64)));
    let pivot = rank;
    for (let j = rank + 1; j < rows; j++) {
      if (Math.abs(data[col * rows + j]!) > Math.abs(data[col * rows + pivot]!)) pivot = j;
    }
    const p = data[col * rows + pivot]!;
    if (Math.abs(p) <= tol) continue;
    if (pivot !== rank) {
      determinant *= -1;
      for (const [matrix, cols] of [[data, a.cols], [right, rhs?.cols ?? 0]] as const) {
        for (let j = 0; j < cols; j++) {
          const x = j * rows + rank;
          const y = j * rows + pivot;
          [matrix[x], matrix[y]] = [matrix[y]!, matrix[x]!];
        }
      }
    }
    determinant *= p;
    for (let j = col; j < a.cols; j++) data[j * rows + rank] = data[j * rows + rank]! / p;
    for (let j = 0; j < (rhs?.cols ?? 0); j++) right[j * rows + rank] = right[j * rows + rank]! / p;
    for (let i = 0; i < rows; i++) {
      if (i === rank) continue;
      const multiplier = data[col * rows + i]!;
      if (multiplier === 0) continue;
      tick(Math.max(1, Math.ceil((a.cols - col + (rhs?.cols ?? 0)) / 64)));
      for (let j = col; j < a.cols; j++) data[j * rows + i] = data[j * rows + i]! - multiplier * data[j * rows + rank]!;
      for (let j = 0; j < (rhs?.cols ?? 0); j++) right[j * rows + i] = right[j * rows + i]! - multiplier * right[j * rows + rank]!;
    }
    rank++;
  }
  return { rank, determinant: rank < rows ? 0 : determinant, solution: num(right, rows, rhs?.cols ?? 0), reduced: num(data, rows, a.cols) };
}

export function solveLinear(a: Numeric, b: Numeric, tick: Tick, pos: SourcePos): Numeric {
  if (a.rows !== b.rows) runtime('phép chia ma trận cần hai đối số có cùng số hàng sau khi sắp xếp.', pos, 'dimension-mismatch');
  if (a.imag || b.imag) runtime('phép chia ma trận hiện cần ma trận thực.', pos);
  const solveSquare = (left: Numeric, right: Numeric) => {
    const result = eliminate(left, right, tick);
    if (result.rank !== left.rows) runtime('ma trận suy biến. Kiểm tra hạng của ma trận.', pos, 'singular-matrix');
    return result.solution;
  };
  if (a.rows === a.cols) return solveSquare(a, b);
  const transposed = num(
    Array.from({ length: a.data.length }, (_, index) => a.data[index % a.cols * a.rows + Math.floor(index / a.cols)]!),
    a.cols, a.rows,
  );
  return a.rows > a.cols
    ? solveSquare(matmul(transposed, a, tick, pos), matmul(transposed, b, tick, pos))
    : matmul(transposed, solveSquare(matmul(a, transposed, tick, pos), b), tick, pos);
}
