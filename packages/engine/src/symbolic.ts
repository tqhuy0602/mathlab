import type { Expr } from './ast';
import { runtime } from './errors';
import { parseProgram } from './parser';
import type { MValue, SourcePos } from './types';
import { number, sym, type Tick } from './values';

type Op = '+' | '-' | '*' | '/' | '^';
type Symbolic =
  | { kind: 'num'; value: number }
  | { kind: 'var'; name: string }
  | { kind: 'op'; op: Op; a: Symbolic; b: Symbolic }
  | { kind: 'fn'; name: string; arg: Symbolic };

const constant = (value: number): Symbolic => ({ kind: 'num', value });
const variable = (name: string): Symbolic => ({ kind: 'var', name });
const call = (name: string, arg: Symbolic): Symbolic => ({ kind: 'fn', name, arg });
const constants: Record<string, number> = { pi: Math.PI, Inf: Infinity, NaN };
const functions: Record<string, (x: number) => number> = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, exp: Math.exp, log: Math.log, log10: Math.log10,
  sqrt: Math.sqrt, abs: Math.abs, asin: Math.asin, acos: Math.acos, atan: Math.atan,
  sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, sign: Math.sign,
};
const ops: Record<Op, (a: number, b: number) => number> = {
  '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b, '/': (a, b) => a / b, '^': (a, b) => a ** b,
};
const priorities: Record<Op, number> = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 3 };
const is = (s: Symbolic, value: number) => s.kind === 'num' && s.value === value;

function render(s: Symbolic, parent = 0, depth = 0): string {
  if (depth > 200) runtime('biểu thức symbolic lồng quá sâu. Hãy chia nhỏ biểu thức.');
  if (s.kind === 'num') {
    const text = String(s.value).replace('Infinity', 'Inf');
    return s.value < 0 && parent >= 3 ? `(${text})` : text;
  }
  if (s.kind === 'var') return s.name;
  if (s.kind === 'fn') return `${s.name}(${render(s.arg, 0, depth + 1)})`;
  const p = priorities[s.op];
  const text = `${render(s.a, p, depth + 1)}${s.op}${render(s.b, p + 1, depth + 1)}`;
  if (text.length > 40_000) runtime('biểu thức symbolic quá dài. Hãy chia nhỏ biểu thức.');
  return p < parent ? `(${text})` : text;
}

function make(op: Op, a: Symbolic, b: Symbolic): Symbolic {
  if (a.kind === 'num' && b.kind === 'num') return constant(ops[op](a.value, b.value));
  if (op === '+' && is(a, 0)) return b;
  if ((op === '+' || op === '-') && is(b, 0)) return a;
  if (op === '-' && render(a) === render(b)) return constant(0);
  if (op === '+' && render(a) === render(b)) return make('*', constant(2), a);
  if (op === '*' && (is(a, 0) || is(b, 0))) return constant(0);
  if (op === '*' && is(a, 1)) return b;
  if ((op === '*' || op === '/' || op === '^') && is(b, 1)) return a;
  if (op === '*' && a.kind === 'num' && b.kind === 'op' && b.op === '*' && b.a.kind === 'num') {
    return make('*', constant(a.value * b.a.value), b.b);
  }
  if (op === '^' && is(b, 0)) return constant(1);
  if (op === '^' && is(a, 1)) return constant(1);
  if (op === '/' && is(a, 0)) return constant(0);
  if (op === '/' && render(a) === render(b)) return constant(1);
  if (op === '*' && render(a) === render(b)) return make('^', a, constant(2));
  return { kind: 'op', op, a, b };
}

function fromAst(e: Expr, depth = 0): Symbolic {
  if (depth > 200) runtime('biểu thức symbolic lồng quá sâu. Hãy chia nhỏ biểu thức.', e.pos);
  const read = (node: Expr) => fromAst(node, depth + 1);
  if (e.type === 'Number' && !e.imaginary) return constant(e.value);
  if (e.type === 'Ident') return Object.hasOwn(constants, e.name) ? constant(constants[e.name]!) : variable(e.name);
  if (e.type === 'Unary' && (e.op === '+' || e.op === '-')) {
    const arg = read(e.operand);
    return e.op === '+' ? arg : make('*', constant(-1), arg);
  }
  if (e.type === 'Binary' && Object.hasOwn(ops, e.op.replace(/^\./, ''))) {
    return make(e.op.replace(/^\./, '') as Op, read(e.left), read(e.right));
  }
  if (e.type === 'Call' && e.name && Object.hasOwn(functions, e.name) && e.args.length === 1) {
    return call(e.name, read(e.args[0]!));
  }
  runtime('không đọc được biểu thức symbolic. Dùng một biểu thức đại số vô hướng.', e.pos);
}

export function parseSymbol(text: string): Symbolic {
  const program = parseProgram(text);
  const stmt = program.body[0];
  if (program.body.length !== 1 || stmt?.type !== 'Expression') runtime('cần một biểu thức symbolic.');
  return fromAst(stmt.value);
}

export function readSymbol(value: MValue | undefined, pos?: SourcePos): Symbolic {
  if (value?.type === 'sym' || value?.type === 'char') return parseSymbol(value.text);
  return constant(number(value, pos));
}

export const makeSymbol = (value: MValue | undefined, pos?: SourcePos) => sym(render(readSymbol(value, pos)));

export function symbolicBinary(op: string, a: MValue, b: MValue, pos: SourcePos): MValue {
  const mapped = op.replace(/^\./, '');
  if (mapped === '==') return sym(render(make('-', readSymbol(a), readSymbol(b))));
  if (!Object.hasOwn(ops, mapped)) runtime(`toán tử \`${op}\` chưa hỗ trợ biểu thức symbolic.`, pos);
  return sym(render(make(mapped as Op, readSymbol(a, pos), readSymbol(b, pos))));
}

export function symbolicUnary(name: string, value: MValue): MValue | undefined {
  return Object.hasOwn(functions, name) ? sym(render(call(name, readSymbol(value)))) : undefined;
}

export function variables(s: Symbolic, into = new Set<string>()): Set<string> {
  if (s.kind === 'var') into.add(s.name);
  if (s.kind === 'op') { variables(s.a, into); variables(s.b, into); }
  if (s.kind === 'fn') variables(s.arg, into);
  return into;
}

export function evaluateSymbol(s: Symbolic, values: Record<string, number> = {}): number {
  switch (s.kind) {
    case 'num': return s.value;
    case 'var': return Object.hasOwn(values, s.name) ? values[s.name]! : NaN;
    case 'op': return ops[s.op](evaluateSymbol(s.a, values), evaluateSymbol(s.b, values));
    case 'fn': return functions[s.name]!(evaluateSymbol(s.arg, values));
  }
}

export function substitute(s: Symbolic, name: string, value: Symbolic): Symbolic {
  switch (s.kind) {
    case 'var': return s.name === name ? value : s;
    case 'op': return make(s.op, substitute(s.a, name, value), substitute(s.b, name, value));
    case 'fn': {
      const arg = substitute(s.arg, name, value);
      return arg.kind === 'num' ? constant(functions[s.name]!(arg.value)) : call(s.name, arg);
    }
    default: return s;
  }
}

function differentiate(s: Symbolic, x: string, tick: Tick): Symbolic {
  tick();
  if (s.kind === 'num') return constant(0);
  if (s.kind === 'var') return constant(Number(s.name === x));
  const d = (arg: Symbolic) => differentiate(arg, x, tick);
  if (s.kind === 'fn') {
    const u = s.arg;
    const derivatives: Record<string, () => Symbolic> = {
      sin: () => call('cos', u),
      cos: () => make('*', constant(-1), call('sin', u)),
      exp: () => s,
      log: () => make('/', constant(1), u),
      log10: () => make('/', constant(1), make('*', u, constant(Math.log(10)))),
      tan: () => make('/', constant(1), make('^', call('cos', u), constant(2))),
      sqrt: () => make('/', constant(1), make('*', constant(2), s)),
      abs: () => call('sign', u),
      sinh: () => call('cosh', u),
      cosh: () => call('sinh', u),
      tanh: () => make('/', constant(1), make('^', call('cosh', u), constant(2))),
      atan: () => make('/', constant(1), make('+', constant(1), make('^', u, constant(2)))),
      asin: () => make('/', constant(1), call('sqrt', make('-', constant(1), make('^', u, constant(2))))),
      acos: () => make('/', constant(-1), call('sqrt', make('-', constant(1), make('^', u, constant(2))))),
    };
    const outer = derivatives[s.name];
    if (!outer) runtime(`chưa có quy tắc đạo hàm symbolic cho \`${s.name}\`.`);
    return make('*', outer(), d(u));
  }
  const { a, b, op } = s;
  const da = d(a);
  const db = d(b);
  if (op === '+' || op === '-') return make(op, da, db);
  if (op === '*') return make('+', make('*', da, b), make('*', a, db));
  if (op === '/') return make('/', make('-', make('*', da, b), make('*', a, db)), make('^', b, constant(2)));
  if (is(db, 0)) return make('*', make('*', b, make('^', a, make('-', b, constant(1)))), da);
  return make('*', s, make('+', make('*', db, call('log', a)), make('/', make('*', b, da), a)));
}

function integrate(s: Symbolic, x: string, tick: Tick): Symbolic | undefined {
  tick();
  const v = variable(x);
  if (!variables(s).has(x)) return make('*', s, v);
  if (s.kind === 'var') return make('/', make('^', v, constant(2)), constant(2));
  if (s.kind === 'op') {
    const { a, b, op } = s;
    if (op === '+' || op === '-') {
      const left = integrate(a, x, tick);
      const right = integrate(b, x, tick);
      return left && right ? make(op, left, right) : undefined;
    }
    if (op === '*' || op === '/') {
      if (!variables(b).has(x)) {
        const result = integrate(a, x, tick);
        return result && make(op, result, b);
      }
      if (op === '*' && !variables(a).has(x)) {
        const result = integrate(b, x, tick);
        return result && make('*', a, result);
      }
    }
    if (op === '^' && !variables(b).has(x)) {
      const slope = differentiate(a, x, tick);
      if (!variables(slope).has(x) && !is(slope, 0)) {
        const exponent = make('+', b, constant(1));
        const primitive = is(exponent, 0) ? call('log', call('abs', a)) : make('/', make('^', a, exponent), exponent);
        return make('/', primitive, slope);
      }
    }
  }
  if (s.kind === 'fn' && ['sin', 'cos', 'exp'].includes(s.name)) {
    const slope = differentiate(s.arg, x, tick);
    if (!variables(slope).has(x) && !is(slope, 0)) {
      const primitive = s.name === 'sin' ? make('*', constant(-1), call('cos', s.arg)) : s.name === 'cos' ? call('sin', s.arg) : s;
      return make('/', primitive, slope);
    }
  }
}

function polynomial(s: Symbolic, x: string, tick: Tick, max = 60): Symbolic[] | undefined {
  tick();
  if (!variables(s).has(x)) return [s];
  if (s.kind === 'var') return [constant(0), constant(1)];
  if (s.kind !== 'op') return;
  const a = polynomial(s.a, x, tick, max);
  const b = polynomial(s.b, x, tick, max);
  if (!a || !b) return;
  const mul = (p: Symbolic[], q: Symbolic[]) => {
    const size = p.length + q.length - 1;
    if (size > max + 1) return;
    const out = Array.from({ length: size }, () => constant(0));
    p.forEach((l, i) => q.forEach((r, j) => {
      tick();
      out[i + j] = make('+', out[i + j]!, make('*', l, r));
    }));
    return out;
  };
  if (s.op === '+' || s.op === '-') {
    return Array.from({ length: Math.max(a.length, b.length) }, (_, i) => make(s.op, a[i] ?? constant(0), b[i] ?? constant(0)));
  }
  if (s.op === '*') return mul(a, b);
  if (s.op === '/' && b.length === 1) return a.map(v => make('/', v, b[0]!));
  if (s.op === '^' && b[0]?.kind === 'num' && b.length === 1 && Number.isInteger(b[0].value) && b[0].value >= 0 && b[0].value <= max) {
    let result = [constant(1)];
    for (let i = 0; i < b[0].value; i++) {
      const next = mul(result, a);
      if (!next) return;
      result = next;
    }
    return result;
  }
}

function distribute(s: Symbolic, tick: Tick): Symbolic {
  tick();
  if (s.kind !== 'op') return s;
  const a = distribute(s.a, tick);
  const b = distribute(s.b, tick);
  const product = (l: Symbolic, r: Symbolic): Symbolic => {
    tick();
    if (l.kind === 'op' && (l.op === '+' || l.op === '-')) return make(l.op, product(l.a, r), product(l.b, r));
    if (r.kind === 'op' && (r.op === '+' || r.op === '-')) return make(r.op, product(l, r.a), product(l, r.b));
    return make('*', l, r);
  };
  return s.op === '*' ? product(a, b) : make(s.op, a, b);
}

export function symbolicOperation(name: string, args: MValue[], tick: Tick, pos: SourcePos): MValue | number[] {
  const s = readSymbol(args[0], pos);
  const fallback = [...variables(s)].sort()[0] ?? 'x';
  const variableName = (v: MValue | undefined) => {
    if (!v) return fallback;
    const expr = readSymbol(v, pos);
    if (expr.kind !== 'var') runtime('chọn một tên biến symbolic.', pos);
    return expr.name;
  };
  let result: Symbolic;
  switch (name) {
    case 'diff': {
      if (args.length === 2 && args[1]?.type === 'sym' && readSymbol(args[1], pos).kind === 'num') args = [args[0]!, { type: 'double', rows: 1, cols: 1, data: [evaluateSymbol(readSymbol(args[1], pos))] }];
      const x = args[1]?.type === 'double' ? fallback : variableName(args[1]);
      const n = args[2] ? number(args[2], pos) : args[1]?.type === 'double' ? number(args[1], pos) : 1;
      if (!Number.isInteger(n) || n < 0) runtime('bậc đạo hàm cần là số nguyên không âm.', pos);
      result = s;
      for (let i = 0; i < n; i++) result = differentiate(result, x, tick);
      break;
    }
    case 'int': {
      const x = args[1]?.type === 'double' ? fallback : variableName(args[1]);
      const terms = polynomial(s, x, tick);
      const v = variable(x);
      const primitive = terms?.reduce((sum, coefficient, i) =>
        make('+', sum, make('*', make('/', coefficient, constant(i + 1)), make('^', v, constant(i + 1)))), constant(0)) ??
        integrate(s, x, tick);
      if (!primitive) runtime('int chưa tìm được nguyên hàm cho biểu thức này.', pos);
      const bounds = args[1]?.type === 'double' ? args.slice(1) : args.slice(2);
      if (bounds.length && bounds.length !== 2) runtime('tích phân xác định cần cận dưới và cận trên.', pos);
      result = bounds.length === 2
        ? make('-', substitute(primitive, x, readSymbol(bounds[1], pos)), substitute(primitive, x, readSymbol(bounds[0], pos)))
        : primitive;
      break;
    }
    case 'subs':
      result = substitute(s, args.length < 3 ? fallback : variableName(args[1]), readSymbol(args.at(-1), pos));
      break;
    case 'expand': case 'simplify': {
      const terms = polynomial(s, fallback, tick);
      const v = variable(fallback);
      result = terms?.reduceRight((sum, coefficient, i) =>
        make('+', sum, make('*', coefficient, make('^', v, constant(i)))), constant(0)) ??
        (name === 'expand' ? distribute(s, tick) : s);
      break;
    }
    case 'solve': {
      const p = polynomial(s, variableName(args[1]), tick, 2);
      if (!p || p.some(term => variables(term).size)) runtime('solve hỗ trợ phương trình một ẩn bậc tối đa 2 với hệ số số học.', pos);
      const [c = 0, b = 0, a = 0] = p.map(term => evaluateSymbol(term));
      if (!a) return b ? [-c / b] : [];
      const discriminant = b * b - 4 * a * c;
      if (discriminant < 0) return [];
      if (!discriminant) return [-b / (2 * a)];
      return [(-b + Math.sqrt(discriminant)) / (2 * a), (-b - Math.sqrt(discriminant)) / (2 * a)].sort((l, r) => l - r);
    }
    default: result = s;
  }
  return sym(render(result));
}
