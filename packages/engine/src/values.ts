import { runtime } from './errors';
import type { MValue, SourcePos } from './types';

export const integerLimits = {
  int8: [-128, 127],
  int16: [-32768, 32767],
  int32: [-2147483648, 2147483647],
  uint8: [0, 255],
} as const;

export type IntegerClass = keyof typeof integerLimits;
// Keep the MATLAB class alongside the numeric data in the public MValue representation.
export type Numeric = Extract<MValue, { type: 'double' }> & { integerClass?: IntegerClass };
export type Cell = Extract<MValue, { type: 'cell' }>;
export type Tick = (count?: number) => void;
export const MAX_ELEMENTS = 2_000_000;

export function capacity(rows: number, cols: number, pos?: SourcePos): number {
  if (![rows, cols].every(n => Number.isSafeInteger(n) && n >= 0)) {
    runtime('kích thước mảng cần là số nguyên không âm.', pos, 'dimension-mismatch');
  }
  const count = rows * cols;
  if (count > MAX_ELEMENTS || rows > MAX_ELEMENTS || cols > MAX_ELEMENTS) {
    runtime('mảng quá lớn. Hãy giảm kích thước mảng.', pos, 'array-too-large');
  }
  return count;
}

export function num(data: number[], rows = 1, cols = data.length, imag?: number[], integerType?: IntegerClass): Numeric {
  return { type: 'double', rows, cols, data, ...(imag && { imag }), ...(integerType && { integerClass: integerType }) };
}

export function integerClass(value: MValue): IntegerClass | undefined {
  return value.type === 'double' ? (value as Numeric).integerClass : undefined;
}

export function className(value: MValue): string {
  return integerClass(value) ?? value.type;
}

export function toInteger(value: number, type: IntegerClass): number {
  const [min, max] = integerLimits[type];
  const rounded = value < 0 ? -Math.round(-value) : Math.round(value);
  return Math.min(max, Math.max(min, rounded)) || 0;
}

export const scalar = (value: number): Numeric => num([value], 1, 1);
export const empty = (): Numeric => num([], 0, 0);
export const logical = (data: boolean[], rows = 1, cols = data.length): MValue => ({ type: 'logical', rows, cols, data });
export const char = (text: string): MValue => ({ type: 'char', rows: 1, cols: text.length, text });
export const cell = (items: MValue[], rows = 1, cols = items.length): Cell => ({ type: 'cell', rows, cols, items });
export const struct = (fields: Record<string, MValue> = {}): MValue => ({ type: 'struct', fields });
export const sym = (text: string): MValue => ({ type: 'sym', text });

export function shape(value: MValue): [number, number] {
  return 'rows' in value ? [value.rows, value.cols] : [1, 1];
}

export function count(value: MValue): number {
  const [rows, cols] = shape(value);
  return rows * cols;
}

export function numeric(value: MValue | undefined, pos?: SourcePos): Numeric {
  if (value?.type === 'double') return value;
  if (value?.type === 'logical') return num(value.data.map(Number), value.rows, value.cols);
  if (value?.type === 'char') return num(characters(value).map(c => c.charCodeAt(0)), value.rows, value.cols);
  runtime('cần giá trị số. Kiểm tra kiểu dữ liệu của đối số.', pos, 'invalid-type');
}

export function real(value: MValue | undefined, pos?: SourcePos): Numeric {
  const n = numeric(value, pos);
  if (n.imag?.some(x => x !== 0)) runtime('phép tính này cần số thực.', pos, 'invalid-type');
  return n;
}

export function number(value: MValue | undefined, pos?: SourcePos): number {
  const n = real(value, pos);
  if (n.data.length !== 1) runtime('cần một số vô hướng. Kiểm tra số phần tử của đối số.', pos, 'dimension-mismatch');
  return n.data[0]!;
}

export function string(value: MValue | undefined, pos?: SourcePos): string {
  if (value?.type !== 'char') runtime('cần một chuỗi ký tự.', pos, 'invalid-type');
  return value.text;
}

export function truth(value: MValue, pos?: SourcePos, scalarOnly = false): boolean {
  const n = numeric(value, pos);
  if (scalarOnly && n.data.length !== 1) runtime('toán tử logic ngắn mạch cần điều kiện vô hướng.', pos, 'dimension-mismatch');
  return n.data.length > 0 && n.data.every((x, i) => x !== 0 || (n.imag?.[i] ?? 0) !== 0);
}

export function range(first: number, step: number, last: number, pos?: SourcePos): Numeric {
  if (!Number.isFinite(first) || !Number.isFinite(last) || !Number.isFinite(step) || step === 0) {
    runtime('range cần cận hữu hạn và bước khác 0.', pos);
  }
  const intervals = (last - first) / step;
  const tol = 4 * Number.EPSILON * Math.max(1, Math.abs(intervals));
  const n = Math.max(0, Math.floor(intervals + tol) + 1);
  capacity(1, n, pos);
  const exactEnd = n > 1 && Math.abs(intervals - (n - 1)) <= tol;
  return num(Array.from({ length: n }, (_, i) => exactEnd && i === n - 1 ? last : first + i * step));
}

function characters(value: Extract<MValue, { type: 'char' }>): string[] {
  if (value.rows === 1) return value.text.split('');
  const lines = value.text.split('\n');
  return Array.from({ length: count(value) }, (_, i) => lines[i % value.rows]?.[Math.floor(i / value.rows)] ?? ' ');
}

type Elements = (number | boolean | string | MValue)[];
function elements(value: MValue): Elements {
  switch (value.type) {
    case 'double': case 'logical': return value.data;
    case 'cell': return value.items;
    case 'char': return characters(value);
    default: return [value];
  }
}

function rebuild(type: MValue['type'], data: Elements, rows: number, cols: number, imag?: number[], integerType?: IntegerClass): MValue {
  switch (type) {
    case 'double': return num(data as number[], rows, cols, imag, integerType);
    case 'logical': return logical(data as boolean[], rows, cols);
    case 'cell': return cell(data as MValue[], rows, cols);
    case 'char': {
      const lines = Array.from({ length: rows }, () => '');
      for (let i = 0; i < data.length; i++) lines[i % rows] += data[i] as string;
      return { type, rows, cols, text: lines.join('\n') };
    }
    default: return data[0] as MValue;
  }
}

export function select(value: MValue, offsets: number[], rows: number, cols: number): MValue {
  const data = elements(value);
  const imag = value.type === 'double' && value.imag ? offsets.map(i => value.imag![i]!) : undefined;
  return rebuild(value.type, offsets.map(i => data[i]!), rows, cols, imag, integerClass(value));
}

export function transpose(value: MValue, conjugate = false): MValue {
  const [rows, cols] = shape(value);
  const result = select(value, Array.from({ length: rows * cols }, (_, i) => i % cols * rows + Math.floor(i / cols)), cols, rows);
  if (conjugate && result.type === 'double' && result.imag) result.imag = result.imag.map(x => -x);
  return result;
}

export function reshape(value: MValue, rows: number, cols: number, pos?: SourcePos): MValue {
  if (capacity(rows, cols, pos) !== count(value)) runtime('reshape cần giữ nguyên số phần tử.', pos, 'dimension-mismatch');
  return rebuild(value.type, elements(value), rows, cols, value.type === 'double' ? value.imag : undefined, integerClass(value));
}

export function concat(groups: MValue[][], pos?: SourcePos): MValue {
  const blocks = groups.map(row => row.filter(v => {
    const [r, c] = shape(v);
    return r !== 0 || c !== 0;
  })).filter(row => row.length);
  const flat = blocks.flat();
  if (!flat.length) return empty();
  const rowCounts = blocks.map(row => shape(row[0]!)[0]);
  const colCounts = blocks.map(row => row.reduce((total, val) => total + shape(val)[1], 0));
  if (blocks.some((row, i) => row.some(v => shape(v)[0] !== rowCounts[i])) || colCounts.some(n => n !== colCounts[0])) {
    runtime('không thể ghép các mảng vì kích thước hàng hoặc cột không khớp.', pos, 'dimension-mismatch');
  }
  let type = flat[0]!.type;
  const isNumber = (v: MValue) => v.type === 'double' || v.type === 'logical';
  if (flat.every(isNumber) && flat.some(v => v.type === 'double')) type = 'double';
  const rows = rowCounts.reduce((a, b) => a + b, 0);
  const cols = colCounts[0]!;
  const size = capacity(rows, cols, pos);
  if (flat.length === 1) return flat[0]!;
  if (flat.some(v => v.type !== type && !(type === 'double' && isNumber(v))) ||
    !['double', 'logical', 'char', 'cell'].includes(type)) {
    runtime('các phần tử ghép mảng cần có kiểu dữ liệu tương thích.', pos, 'invalid-type');
  }
  const result: Elements = Array(size);
  const imag = flat.some(v => v.type === 'double' && v.imag) ? Array<number>(size).fill(0) : undefined;
  let rowStart = 0;
  for (const [i, row] of blocks.entries()) {
    let colStart = 0;
    for (const v of row) {
      const [r, c] = shape(v);
      const source = elements(type === 'double' ? numeric(v, pos) : v);
      for (let col = 0; col < c; col++) {
        for (let j = 0; j < r; j++) {
          const dest = (colStart + col) * rows + rowStart + j;
          result[dest] = source[col * r + j]!;
          if (imag && v.type === 'double' && v.imag) imag[dest] = v.imag[col * r + j]!;
        }
      }
      colStart += c;
    }
    rowStart += rowCounts[i]!;
  }
  const integerType = integerClass(flat[0]!);
  return rebuild(type, result, rows, cols, imag, integerType && flat.every(v => integerClass(v) === integerType) ? integerType : undefined);
}

export interface Index {
  offsets: number[];
  rows: number;
  cols: number;
  shape: [number, number];
}

function positions(index: MValue | null, limit: number, grow: boolean, pos: SourcePos): number[] {
  if (index === null) return Array.from({ length: limit }, (_, i) => i);
  if (index.type === 'logical') {
    const positions = index.data.flatMap((x, i) => x ? [i] : []);
    if (positions.some(i => i >= limit)) runtime('chỉ số logic vượt kích thước mảng.', pos, 'wrong-index');
    return positions;
  }
  if (index.type !== 'double' || index.imag?.some(i => i !== 0)) {
    runtime('chỉ số cần là số nguyên dương hoặc giá trị logic.', pos, 'wrong-index');
  }
  return index.data.map(i => {
    if (!Number.isSafeInteger(i) || i < 1 || (!grow && i > limit)) {
      runtime(`chỉ số ${i} không hợp lệ. Hãy kiểm tra kích thước mảng và chỉ số bắt đầu từ 1.`, pos, 'wrong-index');
    }
    return i - 1;
  });
}

export function indexOf(value: MValue, args: (MValue | null)[], grow: boolean, pos: SourcePos, assigned?: MValue): Index {
  let [rows, cols] = shape(value);
  if (args.length === 1) {
    const idx = args[0]!;
    const offsets = positions(idx, rows * cols, grow, pos);
    let max = 0;
    for (const index of offsets) max = Math.max(max, index + 1);
    if (idx === null && grow && rows * cols === 0 && assigned && count(assigned)) {
      [rows, cols] = shape(assigned);
      return { offsets: Array.from({ length: rows * cols }, (_, i) => i), rows: rows * cols, cols: 1, shape: [rows, cols] };
    }
    if (idx === null) return { offsets, rows: offsets.length, cols: 1, shape: [rows, cols] };
    const vector = rows === 1 || cols === 1;
    const [ir, ic] = shape(idx);
    if (max > rows * cols) {
      if (rows === 0 || cols === 0 || rows === 1) [rows, cols] = [1, max];
      else if (cols === 1) rows = max;
      else cols = Math.ceil(max / rows);
    }
    capacity(rows, cols, pos);
    const vectorResult = vector && (ir === 1 || ic === 1);
    const column = vectorResult ? rows !== 1 : idx.type === 'logical';
    return {
      offsets, rows: vectorResult || idx.type === 'logical' ? (column ? offsets.length : 1) : ir,
      cols: vectorResult || idx.type === 'logical' ? (column ? 1 : offsets.length) : ic, shape: [rows, cols],
    };
  }
  if (args.length !== 2) runtime('dùng một chỉ số tuyến tính hoặc hai chỉ số hàng và cột.', pos, 'wrong-index');
  const [rr, cc] = assigned ? shape(assigned) : [0, 0];
  const r = positions(args[0]!, args[0] === null && grow && rows === 0 ? rr : rows, grow, pos);
  const c = positions(args[1]!, args[1] === null && grow && cols === 0 ? cc : cols, grow, pos);
  if (r.length && c.length) {
    for (const i of r) rows = Math.max(rows, i + 1);
    for (const i of c) cols = Math.max(cols, i + 1);
  }
  capacity(rows, cols, pos);
  capacity(r.length, c.length, pos);
  return { offsets: c.flatMap(j => r.map(i => j * rows + i)), rows: r.length, cols: c.length, shape: [rows, cols] };
}

export function setIndex(base: MValue, index: Index, assigned: MValue, braces: boolean, pos: SourcePos): MValue {
  if (!['double', 'logical', 'char', 'cell'].includes(base.type)) runtime('kiểu dữ liệu này không hỗ trợ gán chỉ số.', pos);
  if (braces && base.type !== 'cell') runtime('chỉ dùng dấu ngoặc nhọn để lấy hoặc gán nội dung cell.', pos);
  const [r, c] = index.shape;
  const [oldR, oldC] = shape(base);
  const source = elements(base);
  const raw = braces ? [assigned] : elements(assigned);
  const numericAssign = ['double', 'logical'].includes(base.type) && ['double', 'logical', 'char'].includes(assigned.type);
  if (!braces && assigned.type !== base.type && !numericAssign) runtime('kiểu giá trị gán không khớp kiểu mảng.', pos);
  if (raw.length !== 1 && raw.length !== index.offsets.length) {
    runtime('số phần tử cần gán không khớp với vùng chỉ số.', pos, 'dimension-mismatch');
  }
  const fill = base.type === 'char' ? ' ' : base.type === 'logical' ? false : base.type === 'cell' ? empty() : 0;
  const out: Elements = Array(r * c).fill(fill);
  const incomingImag = assigned.type === 'double' ? assigned.imag : undefined;
  const baseImag = base.type === 'double' ? base.imag : undefined;
  const integerType = integerClass(base);
  if (integerType && incomingImag?.some(x => x !== 0)) runtime('mảng số nguyên cần giá trị thực.', pos, 'invalid-type');
  const imag = base.type === 'double' && (baseImag || incomingImag) ? Array<number>(r * c).fill(0) : undefined;
  for (let j = 0; j < oldC; j++) {
    for (let i = 0; i < oldR; i++) {
      out[j * r + i] = source[j * oldR + i]!;
      if (imag && baseImag) imag[j * r + i] = baseImag[j * oldR + i]!;
    }
  }
  index.offsets.forEach((offset, i) => {
    const from = raw.length === 1 ? 0 : i;
    const value = raw[from]!;
    const converted = typeof value === 'string' ? value.charCodeAt(0) : Number(value);
    out[offset] = integerType ? toInteger(converted, integerType) :
      base.type === 'double' ? converted : base.type === 'logical' ? Boolean(converted) : value;
    if (imag) imag[offset] = incomingImag?.[from] ?? 0;
  });
  return rebuild(base.type, out, r, c, imag, integerType);
}

export function deleteIndex(value: MValue, args: (MValue | null)[], pos: SourcePos): MValue {
  const [r, c] = shape(value);
  if (args.length === 1) {
    const deleted = new Set(positions(args[0]!, r * c, false, pos));
    const keep = Array.from({ length: r * c }, (_, i) => i).filter(i => !deleted.has(i));
    return r === 1 ? select(value, keep, 1, keep.length) : c === 1 ? select(value, keep, keep.length, 1) :
      select(value, keep, 1, keep.length);
  }
  if (args.length !== 2 || (args[0] !== null && args[1] !== null)) {
    runtime('để xóa theo hàng hoặc cột, dùng dấu : cho chiều còn lại.', pos, 'wrong-index');
  }
  if (args.every(arg => arg === null)) return select(value, [], 0, 0);
  const alongRows = args[1] === null;
  const deleted = new Set(positions(args[alongRows ? 0 : 1]!, alongRows ? r : c, false, pos));
  const keep = Array.from({ length: r * c }, (_, i) => i).filter(i => !deleted.has(alongRows ? i % r : Math.floor(i / r)));
  return select(value, keep, r - (alongRows ? deleted.size : 0), c - (alongRows ? 0 : deleted.size));
}

export function equal(a: MValue, b: MValue, near = (x: number, y: number) => x === y): boolean {
  const [ar, ac] = shape(a);
  const [br, bc] = shape(b);
  if (ar !== br || ac !== bc) return false;
  if ((a.type === 'double' || a.type === 'logical') && (b.type === 'double' || b.type === 'logical')) {
    const x = numeric(a);
    const y = numeric(b);
    return x.data.every((n, i) => near(n, y.data[i]!) && near(x.imag?.[i] ?? 0, y.imag?.[i] ?? 0));
  }
  switch (a.type) {
    case 'char': case 'sym': case 'function_handle': return b.type === a.type && a.text === b.text;
    case 'cell': return b.type === 'cell' && a.items.every((v, i) => equal(v, b.items[i]!, near));
    case 'struct': return b.type === 'struct' && Object.keys(a.fields).length === Object.keys(b.fields).length &&
      Object.keys(a.fields).every(k => Object.hasOwn(b.fields, k) && equal(a.fields[k]!, b.fields[k]!, near));
    default: return false;
  }
}
