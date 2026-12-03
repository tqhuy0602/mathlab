import type { MValue, WorkspaceVar } from './types';
import { className, count, integerClass, shape, type Numeric, type Tick } from './values';

export type FormatMode = 'short' | 'long' | 'short e' | 'long e' | 'short g' | 'long g' | 'bank' | 'rat';

function exponent(text: string): string {
  return text.replace(/e([+-])(\d)$/, 'e$10$2');
}

function shortScientific(magnitude: number): boolean {
  return Number.isFinite(magnitude) && magnitude !== 0 && (magnitude < 1e-3 || magnitude >= 1e4);
}

export function displayNumber(value: number, mode: FormatMode = 'short', decimals = false): string {
  if (Number.isNaN(value)) return 'NaN';
  if (!Number.isFinite(value)) return value < 0 ? '-Inf' : 'Inf';
  if (mode.endsWith(' e')) return exponent(value.toExponential(mode.startsWith('long') ? 15 : 4));
  if (mode.endsWith(' g')) return exponent(Number(value.toPrecision(mode.startsWith('long') ? 15 : 5)).toString());
  if (mode === 'bank') return value.toFixed(2);
  if (mode === 'rat') {
    for (let q = 1; q <= 1000; q++) {
      const p = Math.round(value * q);
      if (Math.abs(p / q - value) < 1e-10) return q === 1 ? String(p) : `${p}/${q}`;
    }
  }
  if (mode === 'short') {
    if (!decimals && Number.isInteger(value)) return String(value);
    return shortScientific(Math.abs(value)) ? exponent(value.toExponential(4)) : value.toFixed(4);
  }
  if (value !== 0 && (Math.abs(value) >= 1e8 || Math.abs(value) < (mode === 'long' ? 1e-15 : 1e-4))) {
    return exponent(value.toExponential(mode === 'long' ? 15 : 4));
  }
  return !decimals && Number.isInteger(value) ? String(value) : value.toFixed(mode === 'long' ? 15 : 4);
}

function complexText(re: string, im: number | undefined, format: (number: number) => string): string {
  if (im === undefined || im === 0) return re;
  return `${re} ${im < 0 ? '-' : '+'} ${format(Math.abs(im))}i`;
}

function shortMatrixLayout(value: Numeric): { scaleOrder?: number; scientific: boolean } {
  let smallest = Infinity;
  let largest = 0;
  for (const components of [value.data, value.imag ?? []]) {
    for (const n of components) {
      if (!Number.isFinite(n) || n === 0) continue;
      const magnitude = Math.abs(n);
      smallest = Math.min(smallest, magnitude);
      largest = Math.max(largest, magnitude);
    }
  }
  const order = Math.floor(Math.log10(largest));
  if (Math.abs(order) >= 3 && order - Math.floor(Math.log10(smallest)) >= 3) {
    return { scaleOrder: order, scientific: false };
  }
  return { scientific: shortScientific(smallest) || shortScientific(largest) };
}

export function formatValue(value: MValue, mode: FormatMode = 'short', padded = true, tick?: Tick, compact = false): string {
  if (value.type === 'char' || value.type === 'sym' || value.type === 'function_handle') return value.text;
  if (value.type === 'struct') {
    return Object.entries(value.fields).map(([key, v]) => `    ${key}: ${preview(v)}`).join('\n') || '  struct không có trường';
  }
  if (value.type === 'cell') {
    if (!value.items.length) return '{}';
    return Array.from({ length: value.rows }, (_, i) => Array.from({ length: value.cols }, (_, j) => {
      if ((i * value.cols + j) % 1024 === 0) tick?.();
      return `    {${preview(value.items[j * value.rows + i]!)}}`;
    }).join('')).join('\n');
  }
  if (!value.data.length) {
    if (!padded) return '[]';
    const { rows, cols } = value;
    if (rows === 0 && cols === 0 && className(value) === 'double') return '     []';
    const kind = rows === 1 ? 'row vector' : cols === 1 ? 'column vector' : 'matrix';
    return `  ${rows}×${cols} empty ${className(value)} ${kind}`;
  }
  const integer = integerClass(value) !== undefined;
  const complex = value.type === 'double' && (value.imag?.some(n => n !== 0) ?? false);
  const decimal = value.type === 'double' && !integer &&
    (mode === 'short' && complex || value.data.some(n => Number.isFinite(n) && !Number.isInteger(n)));
  const { scaleOrder, scientific } = value.type === 'double' && mode === 'short' && decimal && value.data.length > 1
    ? shortMatrixLayout(value) : { scaleOrder: undefined, scientific: false };
  const scale = scaleOrder === undefined ? 1 : 10 ** scaleOrder;
  const fmt = (n: number) => {
    if (integer) return String(n);
    if (scaleOrder !== undefined && Number.isFinite(n)) return (n / scale).toFixed(4);
    return displayNumber(n, scientific ? 'short e' : mode, decimal);
  };
  const rendered = value.data.map((n, i) => {
    if (i % 1024 === 0) tick?.();
    return value.type === 'logical' ? n ? '1' : '0' : complexText(fmt(Number(n)), value.imag?.[i], fmt);
  });
  let longest = 0;
  const widths = Array<number>(value.cols).fill(0);
  rendered.forEach((s, i) => {
    const col = Math.floor(i / value.rows);
    widths[col] = Math.max(widths[col]!, s.length);
    longest = Math.max(longest, s.length);
  });
  const whole = integer || (!decimal && (mode === 'short' || mode === 'long'));
  const short = mode === 'short' || integer;
  const shortWidth = whole ? Math.max(6, longest + 3) :
    Math.max(10, longest + (complex || scientific || rendered[0]!.includes('e') ? 3 : 4));
  const formatted = Array.from({ length: value.rows }, (_, row) =>
    Array.from({ length: value.cols }, (_, col) => {
      const text = rendered[col * value.rows + row]!;
      if (!padded) return text;
      if (value.type === 'logical') return text.padStart(4);
      if (whole && value.data.length === 1 && /^-?\d+$/.test(text)) {
        const digits = text.startsWith('-') ? text.length - 1 : text.length;
        // Keep the established scalar field for medium-width integers.
        const padding = short && digits <= 3 ? 6 - text.length : short && digits > 6 ? 5 : 4 + digits;
        return ' '.repeat(padding) + text;
      }
      const width = short ? shortWidth :
        whole ? Math.max(6, widths[col]! + 4) : Math.max(mode.startsWith('long') ? 20 : 10, widths[col]! + 3);
      return text.padStart(width);
    }).join(padded ? '' : ' ')).join('\n');
  if (scaleOrder === undefined || !padded) return formatted;
  return `   ${exponent(scale.toExponential(1))} *\n${compact ? '' : '\n'}${formatted}`;
}

export function formatDisplay(value: MValue, mode: FormatMode, compact: boolean, tick?: Tick): string {
  if (value.type === 'char') {
    const rows = value.rows > 1 ? value.text.split('\n') : [value.text];
    return rows.map(row => `    '${row.replaceAll("'", "''")}'`).join('\n');
  }
  const text = formatValue(value, mode, true, tick, compact);
  if (value.type !== 'logical' || !value.data.length) return text;
  const label = value.data.length === 1 ? 'logical' : `${value.rows}×${value.cols} logical array`;
  return `  ${label}\n${compact ? '' : '\n'}${text}`;
}

export function preview(value: MValue): string {
  const [r, c] = shape(value);
  const cls = className(value);
  if (value.type === 'char') return `'${value.text.length > 60 ? `${value.text.slice(0, 57)}...` : value.text}'`;
  if (value.type === 'sym' || value.type === 'function_handle') {
    return value.text.length > 60 ? `${value.text.slice(0, 57)}...` : value.text;
  }
  if (value.type === 'struct') return `<struct: ${Object.keys(value.fields).slice(0, 5).join(', ')}>`;
  if (value.type === 'cell' || count(value) > 12) return `<${r}x${c} ${cls}>`;
  const text = formatValue(value, 'short g', false).replace(/\n/g, '; ');
  return count(value) === 1 ? text : text.trim() === '[]' ? '[]' : `[${text}]`;
}

export function workspaceEntry(name: string, value: MValue): WorkspaceVar {
  return { name, size: shape(value).join('x'), className: className(value), preview: preview(value), value };
}
