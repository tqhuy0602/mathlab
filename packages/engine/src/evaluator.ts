import type { Expr, FunctionNode, Program, Stmt } from './ast';
import { fieldName } from './builtins/io';
import { mathBuiltins } from './builtins/math';
import { binary, unary } from './builtins/operators';
import type { BuiltinContext } from './builtins/registry';
import { symbolDouble } from './builtins/symbols';
import { builtins } from './docs';
import { Budget, errorDetail, MatlabError, runtime } from './errors';
import { formatDisplay, workspaceEntry, type FormatMode } from './format';
import { parseProgram } from './parser';
import { PlotState } from './plot';
import { createRandom } from './random';
import { symbolicBinary, symbolicUnary } from './symbolic';
import type { MValue, RunOptions, RunResult, Session, SourcePos, WorkspaceVar } from './types';
import { capacity, cell, char, concat, count, deleteIndex, empty, equal, indexOf, integerClass, logical, num, number,
  range, scalar, select, setIndex, shape, string, struct, transpose, truth } from './values';

const entryPosition = { line: 1, col: 1 };
const constants: ReadonlyMap<string, MValue> = new Map([
  ['pi', scalar(Math.PI)], ['eps', scalar(Number.EPSILON)],
  ['inf', scalar(Infinity)], ['Inf', scalar(Infinity)],
  ['nan', scalar(NaN)], ['NaN', scalar(NaN)],
  ['i', num([0], 1, 1, [1])], ['j', num([0], 1, 1, [1])],
  ['true', logical([true], 1, 1)], ['false', logical([false], 1, 1)],
]);
const noOutputs = new Set(['disp', 'format', 'clc', 'who', 'whos', 'clear', 'rng', 'error', 'assert', 'syms',
  'close', 'clf', 'hold', 'grid', 'xlabel', 'ylabel', 'zlabel', 'title', 'legend', 'subplot', 'plot', 'plot3',
  'surf', 'mesh', 'contour', 'contour3', 'surfc', 'meshc', 'bar']);
const symbolicOperators = new Set(['+', '-', '*', '/', '^', '.*', './', '.^', '==']);
const numericExpressionNodes = new Set(['Number', 'Ident', 'Matrix', 'Unary', 'Binary', 'Range', 'Transpose']);

type Frame = {
  vars: Map<string, MValue>;
  functions: Functions;
  nargin: number;
  nargout: number;
  numericOnly?: boolean;
};
type Functions = Map<string, DeclaredFunction>;
type DeclaredFunction = { node: FunctionNode; scope: Functions };
type Closure = { kind: 'anonymous'; node: Extract<Expr, { type: 'Anonymous' }>; frame: Frame } |
  { kind: 'named'; name: string; frame: Frame };
type Callable = Closure | { kind: 'declared'; def: DeclaredFunction } | { kind: 'builtin'; name: string };
type Flow = 'Break' | 'Continue' | 'Return' | undefined;
type IndexContext = { end: number };
type Reference = {
  name: string;
  read(): MValue | undefined;
  write(value: MValue): void;
};

function expressionText(node: Expr, depth = 0): string {
  if (depth > 30) return '...';
  const show = (e: Expr) => expressionText(e, depth + 1);
  switch (node.type) {
    case 'Ident': return node.name;
    case 'Number': return String(node.value) + (node.imaginary ? 'i' : '');
    case 'String': return "'" + node.value.replaceAll("'", "''") + "'";
    case 'End': return 'end';
    case 'All': return ':';
    case 'Ignore': return '~';
    case 'Unary': return node.op + show(node.operand);
    case 'Transpose': return show(node.operand) + node.op;
    case 'Binary': {
      const part = (expr: Expr) => expr.type === 'Binary' ? '(' + show(expr) + ')' : show(expr);
      return part(node.left) + node.op + part(node.right);
    }
    case 'Range': return [node.first, ...(node.step ? [node.step] : []), node.last].map(show).join(':');
    case 'Matrix': case 'Cell': {
      const content = node.rows.map(row => row.map(show).join(', ')).join('; ');
      return node.type === 'Matrix' ? '[' + content + ']' : '{' + content + '}';
    }
    case 'Call': case 'CellIndex': {
      const content = node.args.map(show).join(', ');
      return show(node.target) + (node.type === 'Call' ? '(' + content + ')' : '{' + content + '}');
    }
    case 'Field': return show(node.target) + '.' + (typeof node.field === 'string' ? node.field : '(' + show(node.field) + ')');
    case 'Handle': return '@' + node.name;
    case 'Anonymous': return '@(' + node.params.join(', ') + ') ' + show(node.body);
  }
}

function scope(program: Program, into: Functions = new Map()): Functions {
  const declared = new Set<string>();
  for (const statement of program.body) {
    if (statement.type !== 'Function') continue;
    if (declared.has(statement.name)) runtime(`hàm ${statement.name} được khai báo nhiều lần trong cùng file.`, statement.pos, 'duplicate-function');
    declared.add(statement.name);
    into.set(statement.name, { node: statement, scope: into });
  }
  return into;
}

class Execution {
  private readonly budget: Budget;
  private readonly inputs: string[];
  private nextInput = 0;
  private output = '';
  private depth = 0;
  private callDepth = 0;

  constructor(private readonly state: Interpreter, options?: RunOptions) {
    this.budget = new Budget(options?.maxSteps, options?.timeoutMs);
    this.inputs = options?.inputs ?? [];
    if (options?.seed !== undefined) this.state.seed(options.seed);
  }

  private tick(pos?: SourcePos, count?: number): void { this.budget.tick(pos, count); }

  private write(text: string, pos: SourcePos): void {
    this.tick(pos, Math.ceil(text.length / 16));
    this.output += text;
  }

  private display(name: string, value: MValue, pos: SourcePos): void {
    const compact = this.state.compact;
    const detail = formatDisplay(value, this.state.mode, compact, steps => this.tick(pos, steps));
    this.write(name + ' =\n' + (compact ? '' : '\n') + detail + '\n' + (compact ? '' : '\n'), pos);
    this.tick(pos);
  }

  private loadFiles(files: RunOptions['files']): void {
    if (!files) return;
    const staged = new Map(this.state.files);
    for (const [path, source] of Object.entries(files)) {
      this.tick(entryPosition);
      let program: Program;
      try {
        program = parseProgram(source, this.budget);
      } catch (error) {
        if (error instanceof MatlabError && error.detail.kind === 'syntax') {
          throw new MatlabError('syntax', error.reason, error.detail.pos, error.detail.tag, path);
        }
        throw error;
      }
      const name = path.split(/[\\/]/).at(-1)!.replace(/\.m$/, '');
      const first = program.body[0];
      if (!first) {
        staged.delete(name);
        continue;
      }
      if (first.type !== 'Function' || program.body.some(s => s.type !== 'Function')) {
        runtime(`file ${path} cần chứa khai báo function.`, first.pos);
      }
      const local = scope(program);
      const main = local.get(first.name)!;
      local.set(name, main);
      staged.set(name, main);
    }
    this.state.files = staged;
  }

  run(code: string, files: RunOptions['files']): RunResult {
    let error: RunResult['error'];
    try {
      this.tick(entryPosition);
      const program = parseProgram(code, this.budget);
      this.loadFiles(files);
      const frame = this.state.base;
      if (program.body.some(statement => statement.type === 'Function')) {
        frame.functions = scope(program, new Map(frame.functions));
      }
      this.block(program.body, frame);
      this.tick(entryPosition, 0);
    } catch (cause) {
      error = errorDetail(cause);
    }
    return {
      ok: !error, ...(error && { error }), output: this.output, workspace: this.state.getWorkspace(),
      figures: this.state.plots.snapshot(), steps: this.budget.steps, durationMs: Date.now() - this.budget.start,
    };
  }

  callFunction(name: string, args: MValue[], nargout: number, files: RunOptions['files']): ReturnType<Session['callFunction']> {
    try {
      this.tick(entryPosition);
      if (!Number.isSafeInteger(nargout) || nargout < 0 || nargout > 1000) runtime('số đầu ra được yêu cầu không hợp lệ.', entryPosition);
      this.loadFiles(files);
      const target = this.resolve(name, this.state.base, entryPosition);
      const actual = this.call(target, args, nargout, entryPosition, this.state.base);
      return { ok: true, outputs: actual.slice(0, nargout) };
    } catch (error) {
      return { ok: false, outputs: [], error: errorDetail(error) };
    }
  }

  private block(body: Stmt[], frame: Frame): Flow {
    for (const statement of body) {
      const flow = this.statement(statement, frame);
      if (flow) return flow;
    }
    return undefined;
  }

  private statement(node: Stmt, frame: Frame): Flow {
    this.tick(node.pos);
    const nested = (body: Stmt[]) => this.block(body, frame);
    const value = (expr: Expr) => this.value(expr, frame);
    switch (node.type) {
      case 'Assign': {
        if (node.target.type === 'Matrix') {
          const targets = node.target.rows[0]!;
          const values = this.outputs(node.value, frame, targets.length);
          targets.forEach((target, i) => {
            if (target.type === 'Ignore') return;
            const ref = this.reference(target, frame);
            ref.write(values[i]!);
            if (!node.silent) this.display(ref.name, frame.vars.get(ref.name)!, node.pos);
          });
        } else {
          const result = value(node.value);
          const ref = this.reference(node.target, frame);
          ref.write(result);
          if (!node.silent) this.display(ref.name, frame.vars.get(ref.name)!, node.pos);
        }
        return;
      }
      case 'Expression': {
        const variable = node.value.type === 'Ident' && frame.vars.has(node.value.name) ? node.value.name : undefined;
        const [result] = this.outputs(node.value, frame, 0);
        if (!result) return;
        if (!variable) frame.vars.set('ans', result);
        if (!node.silent) this.display(variable ?? 'ans', result, node.pos);
        return;
      }
      case 'Command':
        this.call(this.resolve(node.name, frame, node.pos), node.args.map(arg => char(arg)), 0, node.pos, frame);
        return;
      case 'If': {
        for (const branch of node.branches) if (truth(value(branch.cond), branch.cond.pos)) return nested(branch.body);
        return nested(node.fallback);
      }
      case 'For': {
        const data = value(node.range), [rows, cols] = shape(data);
        for (let column = 0; column < cols; column++) {
          this.tick(node.pos);
          const offsets = Array.from({ length: rows }, (_, i) => column * rows + i);
          frame.vars.set(node.name, select(data, offsets, rows, 1));
          const flow = nested(node.body);
          if (flow === 'Return') return flow;
          if (flow === 'Break') break;
        }
        return;
      }
      case 'While': {
        while (truth(value(node.cond), node.cond.pos)) {
          this.tick(node.pos);
          const flow = nested(node.body);
          if (flow === 'Return') return flow;
          if (flow === 'Break') break;
        }
        return;
      }
      case 'Switch': {
        const selected = value(node.value);
        for (const branch of node.cases) {
          const match = value(branch.match);
          if (match.type === 'cell' ? match.items.some(candidate => equal(candidate, selected)) : equal(match, selected)) return nested(branch.body);
        }
        return nested(node.fallback);
      }
      case 'Break': case 'Continue': case 'Return': return node.type;
      case 'Function': return;
    }
  }

  private value(node: Expr, frame: Frame, index?: IndexContext): MValue {
    return this.outputs(node, frame, 1, index)[0]!;
  }

  private outputs(node: Expr, frame: Frame, nargout: number, index?: IndexContext): MValue[] {
    this.tick(node.pos);
    if (this.depth >= 512) this.budget.stop(node.pos);
    this.depth++;
    try {
      const result = this.evaluate(node, frame, nargout, index);
      if (result.length < nargout) runtime('biểu thức không trả đủ giá trị đầu ra.', node.pos, 'output-count');
      return result;
    } finally {
      this.depth--;
    }
  }

  private evaluate(node: Expr, frame: Frame, nargout: number, index?: IndexContext): MValue[] {
    const v = (part: Expr) => this.value(part, frame, index);
    const pos = node.pos;
    switch (node.type) {
      case 'Number': return [node.imaginary ? num([0], 1, 1, [node.value]) : scalar(node.value)];
      case 'String': return [char(node.value)];
      case 'Ident': {
        const bound = frame.vars.get(node.name);
        if (bound) return [bound];
        const callable = this.lookup(node.name, frame);
        if (callable) return this.call(callable, [], nargout, pos, frame);
        if (constants.has(node.name)) return [constants.get(node.name)!];
        return this.call(this.resolve(node.name, frame, pos), [], nargout, pos, frame);
      }
      case 'End':
        if (index) return [scalar(index.end)];
        runtime('chỉ dùng end trong biểu thức chỉ số của mảng.', pos, 'wrong-index');
      case 'All': case 'Ignore': runtime('vị trí này cần một giá trị MATLAB.', pos);
      case 'Matrix': return [concat(node.rows.map(row => row.map(v)), pos)];
      case 'Cell': {
        const rows = node.rows.length, cols = node.rows[0]?.length ?? 0;
        if (node.rows.some(row => row.length !== cols)) runtime('các hàng của cell cần cùng số phần tử.', pos, 'dimension-mismatch');
        const items = Array.from({ length: capacity(rows, cols, pos) }, (_, i) => v(node.rows[i % rows]![Math.floor(i / rows)]!));
        return [cell(items, rows, cols)];
      }
      case 'Range':
        return [range(number(v(node.first), pos), node.step ? number(v(node.step), pos) : 1, number(v(node.last), pos), pos)];
      case 'Unary': {
        const value = v(node.operand);
        if (value.type === 'sym' && node.op !== '~') return [node.op === '+' ? value : symbolicBinary('-', scalar(0), value, pos)];
        return [unary(node.op, value, pos)];
      }
      case 'Transpose': return [transpose(v(node.operand), node.op === "'")];
      case 'Binary': {
        const left = v(node.left);
        if (node.op === '&&' || node.op === '||') {
          const test = truth(left, pos, true);
          return [logical([test === (node.op === '||') ? test : truth(v(node.right), pos, true)], 1, 1)];
        }
        const right = v(node.right);
        if ((left.type === 'sym' || right.type === 'sym') && symbolicOperators.has(node.op)) return [symbolicBinary(node.op, left, right, pos)];
        return [binary(node.op, left, right, steps => this.tick(pos, steps), pos, node.op === '*' ? expressionText(node) : undefined)];
      }
      case 'Field': {
        const value = v(node.target);
        const key = this.field(node, frame);
        if (value.type !== 'struct' || !Object.hasOwn(value.fields, key)) runtime(`không tìm thấy trường ${key}. Kiểm tra tên trường của struct.`, pos);
        return [value.fields[key]!];
      }
      case 'Handle': {
        this.resolve(node.name, frame, pos);
        return [this.makeHandle(node, { kind: 'named', name: node.name, frame })];
      }
      case 'Anonymous':
        return [this.makeHandle(node, { kind: 'anonymous', node, frame: { ...frame, vars: new Map(frame.vars) } })];
      case 'Call': case 'CellIndex': {
        const identified = node.target.type === 'Ident' ? node.target.name : undefined;
        if (node.type === 'Call' && identified && !frame.vars.has(identified)) {
          const fn = this.lookup(identified, frame);
          if (fn || !constants.has(identified)) {
            const target = fn ?? this.resolve(identified, frame, pos);
            return this.call(target, node.args.map(v), nargout, pos, frame);
          }
        }
        const data = v(node.target);
        if (node.type === 'Call' && data.type === 'function_handle') {
          return this.call(this.handle(data, frame, pos), node.args.map(v), nargout, pos, frame);
        }
        const args = this.indices(data, node.args, frame);
        const ix = indexOf(data, args, false, pos);
        if (node.type === 'CellIndex') {
          if (data.type !== 'cell') runtime('dấu ngoặc nhọn chỉ lấy nội dung của cell.', pos, 'wrong-index');
          return ix.offsets.map(offset => data.items[offset]!);
        }
        if (!['double', 'logical', 'char', 'cell'].includes(data.type)) runtime('kiểu dữ liệu này chưa hỗ trợ lấy phần tử.', pos, 'wrong-index');
        return [select(data, ix.offsets, ix.rows, ix.cols)];
      }
    }
  }

  private field(node: Extract<Expr, { type: 'Field' }>, frame: Frame): string {
    const value = typeof node.field === 'string' ? node.field : string(this.value(node.field, frame), node.pos);
    return fieldName(value, node.pos);
  }

  private indices(base: MValue, args: Expr[], frame: Frame): (MValue | null)[] {
    const dims = shape(base);
    return args.map((expr, i) => expr.type === 'All' ? null : this.value(expr, frame, {
      end: args.length === 1 ? count(base) : dims[i] ?? 1,
    }));
  }

  private reference(node: Expr, frame: Frame, depth = 0): Reference {
    const pos = node.pos;
    this.tick(pos);
    if (depth >= 256) this.budget.stop(pos);
    if (node.type === 'Ident') {
      return { name: node.name, read: () => frame.vars.get(node.name), write: v => { frame.vars.set(node.name, v); } };
    }
    if (node.type === 'Field') {
      const parent = this.reference(node.target, frame, depth + 1), key = this.field(node, frame);
      const base = parent.read() ?? struct();
      if (base.type !== 'struct') runtime('chỉ gán trường vào giá trị kiểu struct.', pos, 'invalid-type');
      return { name: parent.name, read: () => Object.hasOwn(base.fields, key) ? base.fields[key] : undefined,
        write: value => { parent.write(struct({ ...base.fields, [key]: value })); } };
    }
    if (node.type === 'Call' || node.type === 'CellIndex') {
      const parent = this.reference(node.target, frame, depth + 1), previous = parent.read(), braces = node.type === 'CellIndex';
      const base = previous ?? (braces ? cell([], 0, 0) : empty());
      const args = this.indices(base, node.args, frame);
      return {
        name: parent.name,
        read: () => {
          if (!previous) return undefined;
          const ix = indexOf(previous, args, true, pos);
          if (ix.shape.some((n, i) => n !== shape(previous)[i])) return undefined;
          if (braces) {
            if (previous.type !== 'cell' || ix.offsets.length !== 1) runtime('chọn một ô của cell khi gán lồng nhau.', pos, 'wrong-index');
            return previous.items[ix.offsets[0]!];
          }
          return select(previous, ix.offsets, ix.rows, ix.cols);
        },
        write: value => {
          if (previous && !braces && value.type === 'double' && count(value) === 0) {
            parent.write(deleteIndex(previous, args, pos));
            return;
          }
          const initial = previous ?? (braces || value.type === 'cell' ? cell([], 0, 0) :
            value.type === 'char' ? { type: 'char', text: '', rows: 0, cols: 0 } :
              value.type === 'logical' ? logical([], 0, 0) : num([], 0, 0, undefined, integerClass(value)));
          const ix = indexOf(initial, args, true, pos, value);
          if (!braces && args.length === 2 && count(value) > 1 && (ix.rows !== shape(value)[0] || ix.cols !== shape(value)[1])) {
            runtime('số hàng hoặc số cột của giá trị gán không khớp vùng chỉ số.', pos, 'dimension-mismatch');
          }
          parent.write(setIndex(initial, ix, value, braces, pos));
        },
      };
    }
    runtime('vế trái phép gán cần là biến hoặc chỉ số hợp lệ.', pos);
  }

  private lookup(name: string, frame: Frame): Callable | undefined {
    if (frame.numericOnly) return Object.hasOwn(mathBuiltins, name) ? { kind: 'builtin', name } : undefined;
    const def = frame.functions.get(name) ?? this.state.files.get(name);
    if (def) return { kind: 'declared', def };
    if (Object.hasOwn(builtins, name)) return { kind: 'builtin', name };
    return undefined;
  }

  private resolve(name: string, frame: Frame, pos: SourcePos): Callable {
    const bound = frame.vars.get(name);
    if (bound?.type === 'function_handle') return this.handle(bound, frame, pos);
    const callable = this.lookup(name, frame);
    if (callable) return callable;
    runtime(`không tìm thấy biến hoặc hàm \`${name}\`. Kiểm tra lại tên hoặc khai báo trước khi dùng.`, pos, 'undefined-variable');
  }

  private makeHandle(node: Expr, closure: Closure): MValue {
    const handle: MValue = { type: 'function_handle', text: expressionText(node) };
    this.state.handles.set(handle, closure);
    return handle;
  }

  private handle(value: MValue, frame: Frame, pos: SourcePos): Callable {
    if (value.type !== 'function_handle') runtime('cần function handle, ví dụ @(x) x.^2.', pos, 'invalid-type');
    const bound = this.state.handles.get(value);
    if (bound) return bound;
    const expression = this.singleExpression(value.text, pos);
    if (expression.type === 'Handle') return this.resolve(expression.name, frame, pos);
    if (expression.type === 'Anonymous') return { kind: 'anonymous', node: expression, frame };
    runtime('function handle cần bắt đầu bằng @.', pos, 'invalid-type');
  }

  private call(target: Callable, args: MValue[], nargout: number, pos: SourcePos, caller: Frame): MValue[] {
    this.tick(pos);
    this.callDepth++;
    try {
      if (this.callDepth > 128) {
        runtime('đệ quy quá sâu (vượt quá 128 tầng gọi hàm). Kiểm tra điều kiện dừng của hàm đệ quy.', pos, 'stack-overflow');
      }
      if (target.kind === 'named') {
        const callable = this.lookup(target.name, target.frame);
        if (!callable) runtime(`không tìm thấy hàm ${target.name}.`, pos, 'undefined-variable');
        return this.call(callable, args, nargout, pos, caller);
      }
      if (target.kind === 'builtin') {
        if (args.length === 1 && args[0]?.type === 'sym') {
          const result = symbolicUnary(target.name, args[0]);
          if (result) return [result];
        }
        const result = builtins[target.name]!.run(args, this.context(pos, nargout, caller));
        return result === undefined ? [] : Array.isArray(result) ? result : [result];
      }
      if (target.kind === 'anonymous') {
        const { node, frame: captured } = target;
        if (args.length !== node.params.length) runtime('số đối số không khớp danh sách tham số của hàm ẩn danh.', pos, 'argument-count');
        const frame = { ...captured, vars: new Map(captured.vars), nargin: args.length, nargout };
        node.params.forEach((name, i) => { if (name !== '~') frame.vars.set(name, args[i]!); });
        return this.outputs(node.body, frame, nargout);
      }
      const { node, scope } = target.def;
      if (args.length > node.params.length) runtime(`hàm ${node.name} nhận tối đa ${node.params.length} đối số.`, pos, 'argument-count');
      if (nargout > node.outputs.length) runtime(`hàm ${node.name} khai báo ${node.outputs.length} đầu ra.`, pos, 'output-count');
      const frame: Frame = { vars: new Map(), functions: scope, nargin: args.length, nargout };
      args.forEach((arg, i) => {
        const name = node.params[i]!;
        if (name !== '~') frame.vars.set(name, arg);
      });
      this.block(node.body, frame);
      const output = node.outputs.slice(0, Math.max(1, nargout)).map(name => frame.vars.get(name));
      if (output.slice(0, nargout).some(v => v === undefined)) runtime(`hàm ${node.name} cần gán giá trị cho mọi biến đầu ra được yêu cầu.`, pos, 'unassigned-output');
      return output.filter((v): v is MValue => v !== undefined);
    } finally {
      this.callDepth--;
    }
  }

  private singleExpression(code: string, pos: SourcePos): Expr {
    const [statement, extra] = parseProgram(code, this.budget).body;
    if (statement?.type !== 'Expression' || extra) runtime('cần nhập một biểu thức MATLAB.', pos);
    return statement.value;
  }

  private readNumeric(code: string, pos: SourcePos): MValue | undefined {
    if (!code.trim()) return undefined;
    for (const candidate of [code, '[' + code + ']']) {
      try {
        const expression = this.singleExpression(candidate, pos);
        const pending = [expression];
        while (pending.length) {
          const node = pending.pop()!;
          this.tick(pos);
          if (node.type === 'Call' && node.target.type === 'Ident' && Object.hasOwn(mathBuiltins, node.target.name)) {
            for (const child of node.args) pending.push(child);
            continue;
          }
          if (!numericExpressionNodes.has(node.type) || node.type === 'Ident' && !constants.has(node.name)) return undefined;
          for (const child of node.children) pending.push(child as Expr);
        }
        const result = this.value(expression, { vars: new Map(), functions: new Map(), nargin: 0, nargout: 0, numericOnly: true });
        if (result.type === 'double' || result.type === 'logical') return result;
      } catch (error) {
        if (!(error instanceof MatlabError) || error.detail.kind === 'timeout') throw error;
      }
    }
    return undefined;
  }

  private context(pos: SourcePos, nargout: number, frame: Frame): BuiltinContext {
    return {
      pos, nargout, tick: count => this.tick(pos, count), plots: this.state.plots,
      random: () => this.state.random(), normal: () => this.state.normal(),
      seed: seed => this.state.seed(seed), write: text => this.write(text, pos),
      input: (prompt, raw) => {
        this.write(prompt, pos);
        const line = this.inputs[this.nextInput++];
        if (line === undefined) runtime('input đang chờ dữ liệu. Thêm một dòng ở tab Input rồi chạy lại.', pos, 'missing-input');
        if (raw) return char(line);
        if (!line.trim()) return empty();
        return this.value(this.singleExpression(line, pos), frame);
      },
      invoke: (handle, args) => {
        const [value] = this.call(this.handle(handle, frame, pos), args, 1, pos, frame);
        if (!value) runtime('hàm được truyền cần trả về một giá trị.', pos, 'output-count');
        return value;
      },
      arity: (handle, outputs) => {
        let callable = handle.type === 'char' ? this.resolve(handle.text, frame, pos) : this.handle(handle, frame, pos);
        if (callable.kind === 'named') callable = this.lookup(callable.name, callable.frame) ?? callable;
        switch (callable.kind) {
          case 'declared': return outputs ? callable.def.node.outputs.length : callable.def.node.params.length;
          case 'anonymous': return outputs ? 1 : callable.node.params.length;
          case 'builtin': return outputs ? noOutputs.has(callable.name) ? 0 : 1 :
            Number.isFinite(builtins[callable.name]!.maxArgs) ? builtins[callable.name]!.maxArgs : -1;
          default: runtime('không tìm thấy hàm của function handle.', pos);
        }
      },
      has: name => frame.vars.has(name) ? 1 : frame.functions.has(name) || this.state.files.has(name.replace(/\.m$/, '')) ? 2 :
        Object.hasOwn(builtins, name) || constants.has(name) ? 5 : 0,
      isBuiltin: name => Object.hasOwn(builtins, name) || constants.has(name),
      get: name => frame.vars.get(name),
      set: (name, value) => { frame.vars.set(name, value); },
      clear: names => {
        if (!names.length || names.includes('all') || names.includes('vars')) frame.vars.clear();
        else for (const name of names) frame.vars.delete(name);
      },
      clc: () => { this.output = ''; },
      setFormat: mode => {
        if (mode === 'compact' || mode === 'loose') this.state.compact = mode === 'compact';
        else this.state.mode = mode;
      },
      getFormat: () => this.state.mode, names: () => [...frame.vars.keys()].sort(),
      readNumeric: text => this.readNumeric(text, pos),
      symbolDouble: value => symbolDouble(value.text, pos),
      nargin: frame.nargin, outputs: frame.nargout,
    };
  }
}

export class Interpreter implements Session {
  readonly base: Frame = { vars: new Map(), functions: new Map(), nargin: 0, nargout: 0 };
  files: Functions = new Map();
  handles = new WeakMap<MValue, Closure>();
  readonly plots = new PlotState();
  mode: FormatMode = 'short';
  compact = false;
  random = createRandom(Math.floor(Math.random() * 4294967296));
  private spare?: number;

  seed(seed: number): void {
    this.random = createRandom(seed);
    this.spare = undefined;
  }

  normal(): number {
    if (this.spare !== undefined) {
      const result = this.spare;
      this.spare = undefined;
      return result;
    }
    const radius = Math.sqrt(-2 * Math.log(1 - this.random()));
    const angle = 2 * Math.PI * this.random();
    this.spare = radius * Math.sin(angle);
    return radius * Math.cos(angle);
  }

  run(code: string, opts?: RunOptions): RunResult { return new Execution(this, opts).run(code, opts?.files); }

  callFunction(name: string, args: MValue[], nargout = 1, opts?: RunOptions): ReturnType<Session['callFunction']> {
    return new Execution(this, opts).callFunction(name, args, nargout, opts?.files);
  }

  getWorkspace(): WorkspaceVar[] {
    return [...this.base.vars].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([name, value]) => workspaceEntry(name, value));
  }

  reset(): void {
    this.base.vars.clear();
    this.base.functions = new Map();
    this.files.clear();
    this.handles = new WeakMap();
    this.plots.reset();
    this.mode = 'short';
    this.compact = false;
    this.seed(Math.floor(Math.random() * 4294967296));
  }
}
