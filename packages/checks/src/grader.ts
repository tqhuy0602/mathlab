import {
  ENGINE_VERSION, createRandom, createSession, equalValues, evaluateSymbol, getAstFeatures, normalizePlotColor,
  parse, parseSymbol, previewValue, symbolicVariables, type EngineError, type Figure, type MValue,
  type RunResult, type Session, type SurfaceSeries,
} from '@mlab/engine';
import type { CheckResult, GradeResult, Verdict } from '@mlab/schemas';
import type { CheckSpec, FigureExpect, ProblemDef } from './index';

const seed = 0x4d4c4142;
const defaultTol = 1e-9;

type Comparison = Pick<CheckResult, 'passed' | 'expected' | 'actual' | 'explanation' | 'hint'> & { tags?: string[]; runtimeError?: string };
type Execution = { session: Session; result: RunResult };
type Submission = { code: string; files: Record<string, string>; budgetMs: number; isModel: boolean };
type Context = { actual: Execution; expected: Execution; user: Submission; model: Submission; hiddenInput: boolean };

class GradingError extends Error {
  constructor(readonly engine: EngineError) { super(engine.message); }
}

const timeout: EngineError = {
  kind: 'timeout', message: 'Code chạy quá 5 giây. Kiểm tra điều kiện dừng của vòng `while`.',
};
const system = (): never => { throw new Error('Cấu hình hoặc lời giải mẫu của bài chưa hợp lệ.'); };
const quarter = (n: number) => Math.round(n * 4) / 4;

function withinBudget<T>(submission: Submission, run: (timeoutMs: number) => T): T {
  if (submission.budgetMs <= 0) {
    if (submission.isModel) return system();
    throw new GradingError(timeout);
  }
  const before = Date.now();
  try {
    return run(submission.budgetMs);
  } finally {
    submission.budgetMs -= Date.now() - before;
  }
}

function execute(submission: Submission, inputs: string[] = []): Execution {
  const session = createSession();
  const result = withinBudget(submission, timeoutMs => session.run(submission.code, { seed, inputs, files: submission.files, timeoutMs }));
  return { session, result };
}

function requireRun(result: RunResult, isModel: boolean): void {
  if (result.ok) return;
  if (isModel || !result.error) system();
  throw new GradingError(result.error!);
}

function workspace(result: RunResult, name: string): MValue | undefined {
  return result.workspace.find(v => v.name === name)?.value;
}

function near(a: number, b: number, tol: number): boolean {
  return a === b || Number.isNaN(a) && Number.isNaN(b) || Math.abs(a - b) <= tol;
}

function summarize(value?: MValue): string {
  return value ? previewValue(value) : 'Chưa có biến';
}

function variableCheck(spec: Extract<CheckSpec, { varName: string }>, context: Context): Comparison {
  const expected = workspace(context.expected.result, spec.varName);
  const actual = workspace(context.actual.result, spec.varName);
  if (!expected) return system();
  const tol = spec.tol ?? defaultTol;
  const passed = actual !== undefined && (spec.kind === 'symbolic'
    ? withinBudget(context.user, timeoutMs => symbolicEqual(expected, actual, spec.points ?? 10, tol, Date.now() + timeoutMs))
    : equalValues(expected, actual, (a, b) => near(a, b, tol)));
  if (passed) return { passed };
  const tags = !actual ? [spec.kind === 'symbolic' ? 'symbolic-not-declared' : 'undefined-variable'] :
    spec.kind === 'matrix' && 'rows' in expected && 'rows' in actual &&
    (expected.rows !== actual.rows || expected.cols !== actual.cols) ? ['dimension-mismatch'] : [];
  return { passed, expected: summarize(expected), actual: summarize(actual), tags,
    explanation: actual ? `Giá trị của ${spec.varName} chưa khớp với kết quả mẫu.` : `Hãy lưu kết quả vào biến ${spec.varName}.` };
}

function symbolicEqual(reference: MValue, submission: MValue, points: number, tol: number, deadline: number): boolean {
  if (reference.type === 'double' && submission.type === 'double') return equalValues(reference, submission, (a, b) => near(a, b, tol));
  const expression = (value: MValue) => {
    if (value.type === 'sym') return parseSymbol(value.text);
    if (value.type === 'double' && value.data.length === 1 && !value.imag?.some(Boolean)) {
      return parseSymbol(String(value.data[0]!).replace('Infinity', 'Inf'));
    }
    throw new Error('Cần biểu thức symbolic vô hướng.');
  };
  const expected = expression(reference);
  let actual: ReturnType<typeof parseSymbol>;
  try { actual = expression(submission); } catch { return false; }
  const names = new Set([...symbolicVariables(expected), ...symbolicVariables(actual)]);
  if (!names.size) return near(evaluateSymbol(expected), evaluateSymbol(actual), tol);
  const random = createRandom(seed);
  let matched = 0;
  for (let i = 0; i < points * 12 && matched < points; i++) {
    if (Date.now() >= deadline) throw new GradingError(timeout);
    const values = Object.fromEntries([...names].map(name => [name, (random() - 0.33) * 6]));
    const value = evaluateSymbol(expected, values);
    if (!Number.isFinite(value)) continue;
    if (!near(value, evaluateSymbol(actual, values), tol * Math.max(1, Math.abs(value)))) return false;
    matched++;
  }
  return matched === points;
}

function numericValue(values: number[], rows = 1, cols = values.length): MValue {
  return { type: 'double', rows, cols, data: values };
}
function textValue(text: string): MValue {
  return { type: 'char', rows: 1, cols: text.length, text };
}

function caseValue(value: unknown): MValue {
  if (typeof value === 'number') return numericValue([value]);
  if (typeof value === 'boolean') return { type: 'logical', rows: 1, cols: 1, data: [value] };
  if (typeof value === 'string') return textValue(value);
  if (Array.isArray(value)) {
    if (!value.length) return numericValue([], 0, 0);
    if (value.every((entry): entry is number => typeof entry === 'number')) return numericValue(value);
    if (value.every((entry): entry is boolean => typeof entry === 'boolean')) return { type: 'logical', rows: 1, cols: value.length, data: value };
    if (value.every((row): row is number[] => Array.isArray(row) && row.length === value[0]?.length && row.every(x => typeof x === 'number'))) {
      const rows = value.length, cols = value[0]!.length;
      return numericValue(Array.from({ length: rows * cols }, (_, i) => value[i % rows]![Math.floor(i / rows)]!), rows, cols);
    }
  }
  if (value && typeof value === 'object' && 'type' in value &&
      ['double', 'logical', 'char', 'cell', 'struct', 'function_handle', 'sym'].includes(String(value.type))) return value as MValue;
  return system();
}

function boundedCount(value: number, minimum: number, max: number): number {
  if (!Number.isSafeInteger(value) || value < minimum || value > max) return system();
  return value;
}

function functionCheck(spec: Extract<CheckSpec, { kind: 'function' }>, context: Context): Comparison {
  const randomCount = boundedCount(spec.randomCases ?? 0, 0, 1000);
  const nargout = boundedCount(spec.nargout ?? 1, 0, 100);
  const cases = spec.cases.map(args => args.map(caseValue));
  if (randomCount) {
    let params = cases[0]?.length;
    if (params === undefined) {
      const arity = withinBudget(context.model, timeoutMs => context.expected.session.callFunction('nargin', [textValue(spec.fn)], 1, { timeoutMs }));
      const declared = arity.outputs[0];
      if (!arity.ok || declared?.type !== 'double') return system();
      params = declared.data[0];
    }
    if (params === undefined) return system();
    const size = boundedCount(params, 0, 100);
    const random = createRandom(seed);
    for (let i = 0; i < randomCount; i++) {
      cases.push(Array.from({ length: size }, () => numericValue([1 + Math.floor(random() * 100)])));
    }
  }
  if (!cases.length) return system();
  let passedCases = 0;
  for (const [i, args] of cases.entries()) {
    const options = { seed: (seed + i) >>> 0 };
    const reference = withinBudget(context.model, timeoutMs => context.expected.session.callFunction(spec.fn, args, nargout, { ...options, timeoutMs }));
    if (!reference.ok || reference.outputs.length !== nargout) return system();
    const actual = withinBudget(context.user, timeoutMs => context.actual.session.callFunction(spec.fn, args, nargout, { ...options, timeoutMs }));
    if (!actual.ok && actual.error) {
      const error = actual.error;
      if (error.kind === 'timeout') throw new GradingError(timeout);
      // Chi tiết lỗi có thể chứa giá trị của bộ test ẩn do mã nộp tự in vào thông báo.
      const msg = `Hàm ${spec.fn} gặp lỗi trong một bộ kiểm thử. Kiểm tra các trường hợp biên và số đầu ra.`;
      return {
        passed: false,
        expected: `${cases.length}/${cases.length} bộ kiểm thử đúng`,
        actual: `${passedCases}/${cases.length} bộ kiểm thử đúng (gặp lỗi khi chạy)`,
        explanation: msg,
        tags: error.tag ? [error.tag] : [],
        runtimeError: msg,
      };
    }
    if (actual.ok && actual.outputs.length === nargout && actual.outputs.every((v, j) =>
      equalValues(v, reference.outputs[j]!, (a, b) => near(a, b, spec.tol ?? defaultTol)))) passedCases++;
  }
  const passed = passedCases === cases.length;
  return passed ? { passed } : { passed, expected: `${cases.length}/${cases.length} bộ kiểm thử đúng`,
    actual: `${passedCases}/${cases.length} bộ kiểm thử đúng`,
    explanation: `Kiểm tra đầu ra của hàm ${spec.fn} với các đầu vào khác nhau.` };
}

function cleanOutput(text: string): string {
  return text.trim().replace(/\s+/g, ' ');
}

function outputCheck(context: Context): Comparison {
  const expected = context.expected.result.output, actual = context.actual.result.output;
  if (cleanOutput(expected) === cleanOutput(actual)) return { passed: true };
  const extra = !cleanOutput(expected) && cleanOutput(actual) || /\b\w+\s*=\s*\r?\n/.test(actual);
  return { passed: false, expected, actual, tags: extra ? ['missing-semicolon-output'] : [],
    explanation: 'Nội dung trong Command Window chưa khớp mẫu.',
    ...(extra && { hint: 'Thêm dấu chấm phẩy sau phép gán nếu bạn chỉ muốn in bằng disp hoặc fprintf.' }) };
}

function properties(figures: Figure[]): Required<FigureExpect> {
  const axes = figures.flatMap(figure => figure.axes);
  const lines = axes.flatMap(a => a.series.filter(line => line.kind === 'line'));
  return {
    figures: figures.length, lines: lines.length, subplots: axes.length,
    colors: lines.map(line => line.color), lineStyles: lines.map(line => line.lineStyle),
    xlabel: axes.some(a => !!a.xlabel), ylabel: axes.some(a => !!a.ylabel),
    title: axes.some(a => !!a.title), legend: axes.some(a => !!a.legend?.length), grid: axes.some(a => a.grid),
  };
}

function figureCheck(spec: Extract<CheckSpec, { kind: 'figure' }>, context: Context): Comparison {
  const actual = properties(context.actual.result.figures);
  const expected = Object.keys(spec.expect).length ? spec.expect : properties(context.expected.result.figures);
  const different = (Object.keys(expected) as (keyof FigureExpect)[]).filter(key => {
    const needs = expected[key];
    const found = actual[key];
    if (!Array.isArray(needs) || !Array.isArray(found)) return found !== needs;
    return needs.some((v, i) => {
      const name = v.toLowerCase();
      const canonical = key === 'colors' ? normalizePlotColor(name) ?? name : name;
      return canonical !== found[i]?.toLowerCase();
    });
  });
  if (!different.length) return { passed: true };
  const describe = (figure: FigureExpect) => {
    const labels: Record<keyof FigureExpect, string> = { figures: 'Số figure', lines: 'Số đường', subplots: 'Số ô subplot',
      colors: 'Màu', lineStyles: 'Nét', xlabel: 'Nhãn x', ylabel: 'Nhãn y', title: 'Tiêu đề', legend: 'Chú giải', grid: 'Lưới' };
    return different.map(key => {
      const v = figure[key], detail = typeof v === 'boolean' ? v ? 'có' : 'không' : Array.isArray(v) ? v.join(', ') : v;
      return `${labels[key]} ${detail}`;
    }).join('\n');
  };
  const tags = [];
  if (different.some(key => ['xlabel', 'ylabel', 'title', 'legend'].includes(key) && expected[key])) tags.push('missing-label');
  if (different.includes('lineStyles')) tags.push('wrong-linestyle');
  return { passed: false, expected: describe(expected), actual: describe(actual), tags,
    explanation: 'Một số thuộc tính của figure chưa khớp yêu cầu.' };
}

function surfaces(figures: Figure[]): SurfaceSeries[] {
  return figures.flatMap(f => f.axes.flatMap(a => a.series.filter(s => s.kind === 'surface')));
}

function surfaceCheck(spec: Extract<CheckSpec, { kind: 'surface' }>, context: Context): Comparison {
  const reference = surfaces(context.expected.result.figures), actual = surfaces(context.actual.result.figures);
  const count = boundedCount(spec.samples ?? 20, 1, 1000);
  if (!reference.length) return system();
  if (reference.length !== actual.length) return { passed: false, expected: `${reference.length} mặt hoặc lưới`,
    actual: `${actual.length} mặt hoặc lưới`, tags: actual.length ? [] : ['meshgrid-missing'],
    explanation: 'Kiểm tra lệnh vẽ mặt và các ma trận tọa độ.' };
  const random = createRandom(seed);
  const tol = spec.tol ?? defaultTol;
  for (const [i, model] of reference.entries()) {
    const surface = actual[i]!;
    const r = model.z.length, c = model.z[0]?.length ?? 0;
    if (surface.style.startsWith('contour') !== model.style.startsWith('contour') || surface.z.length !== r || surface.z[0]?.length !== c) {
      return { passed: false, expected: `${model.style}, lưới ${r}×${c}`,
        actual: `${surface.style}, lưới ${surface.z.length}×${surface.z[0]?.length ?? 0}`,
        explanation: 'Hãy kiểm tra loại biểu đồ và kích thước lưới tọa độ.', tags: ['meshgrid-missing'] };
    }
    const picked = new Set<number>();
    for (let j = r * c - Math.min(count, r * c); j < r * c; j++) {
      const draw = Math.floor(random() * (j + 1));
      picked.add(picked.has(draw) ? j : draw);
    }
    for (const at of picked) {
      const row = Math.floor(at / c), col = at % c;
      if ((['x', 'y', 'z'] as const).some(axis => !near(model[axis][row]![col]!, surface[axis][row]![col]!, tol))) {
        const point = (s: SurfaceSeries) => [s.x[row]![col]!, s.y[row]![col]!, s.z[row]![col]!].join(', ');
        return { passed: false, expected: point(model), actual: point(surface), explanation: 'Tọa độ trên lưới của bạn khác với mặt mẫu.' };
      }
    }
  }
  return { passed: true };
}

function astCheck(spec: Extract<CheckSpec, { kind: 'ast' }>, user: Submission): Comparison {
  const features = { nodes: new Set<string>(), calls: new Set<string>() };
  for (const code of [user.code, ...Object.values(user.files)]) {
    const parsed = withinBudget(user, () => parse(code));
    if (!parsed.ast) throw new GradingError(parsed.errors[0] ?? timeout);
    const uses = getAstFeatures(parsed.ast);
    uses.nodes.forEach(v => features.nodes.add(v));
    uses.calls.forEach(v => features.calls.add(v));
  }
  const present = (name: string) => features.calls.has(name) || spec.rule === 'uses' && features.nodes.has(name.toLowerCase());
  const failed = spec.names.filter(name => spec.rule === 'notCalls' ? present(name) : !present(name));
  if (!failed.length) return { passed: true };
  return { passed: false, expected: spec.rule === 'notCalls' ? `Không gọi ${spec.names.join(', ')}` : `Dùng ${spec.names.join(', ')}`,
    actual: spec.rule === 'notCalls' ? `Đã gọi ${failed.join(', ')}` : `Chưa dùng ${failed.join(', ')}`,
    explanation: spec.rule === 'notCalls' ? 'Hãy dùng cách làm được yêu cầu trong đề.' : 'Hãy thêm cấu trúc hoặc lời gọi hàm theo yêu cầu đề bài.' };
}

function inputCheck(spec: Extract<CheckSpec, { kind: 'input' }>, context: Context): Comparison {
  if (!spec.inputSets.length) return system();
  let passedSets = 0;
  for (const inputs of spec.inputSets) {
    const reference = execute(context.model, inputs).result;
    requireRun(reference, true);
    const actual = execute(context.user, inputs).result;
    if (!actual.ok) {
      if (actual.error?.kind === 'timeout') throw new GradingError(timeout);
      const msg = 'Code gặp lỗi ở một bộ dữ liệu nhập. Kiểm tra cách đọc và xử lý input.';
      return {
        passed: false,
        expected: `${spec.inputSets.length} bộ dữ liệu đúng`,
        actual: `${passedSets} bộ dữ liệu đúng (gặp lỗi khi chạy)`,
        explanation: msg,
        tags: actual.error?.tag ? [actual.error.tag] : [],
        runtimeError: msg,
      };
    }
    if (!spec.varNames.length) {
      if (cleanOutput(actual.output) === cleanOutput(reference.output)) passedSets++;
      continue;
    }
    const results = spec.varNames.map(name => [workspace(reference, name), workspace(actual, name)] as const);
    if (results.some(([expected]) => !expected)) return system();
    if (results.every(([expected, received]) => received && equalValues(expected!, received, (a, b) => near(a, b, spec.tol ?? defaultTol)))) passedSets++;
  }
  const passed = passedSets === spec.inputSets.length;
  return passed ? { passed } : { passed, expected: `${spec.inputSets.length} bộ dữ liệu đúng`, actual: `${passedSets} bộ dữ liệu đúng`,
    explanation: 'Kiểm tra kết quả khi input nhận các bộ dữ liệu khác nhau.' };
}

function compare(spec: CheckSpec, context: Context): Comparison {
  if (spec.tol !== undefined && (!Number.isFinite(spec.tol) || spec.tol < 0)) return system();
  switch (spec.kind) {
    case 'value': case 'matrix': return variableCheck(spec, context);
    case 'symbolic': {
      boundedCount(spec.points ?? 10, 1, 1000);
      return variableCheck(spec, context);
    }
    case 'function': return functionCheck(spec, context);
    case 'output': return outputCheck(context);
    case 'figure': return figureCheck(spec, context);
    case 'surface': return surfaceCheck(spec, context);
    case 'ast': return astCheck(spec, context.user);
    case 'input': return inputCheck(spec, context);
  }
}

export function label(spec: CheckSpec): string {
  if (spec.label !== undefined) return spec.label;
  switch (spec.kind) {
    case 'value': return `Giá trị biến ${spec.varName}`;
    case 'matrix': return `Ma trận ${spec.varName}`;
    case 'symbolic': return `Biểu thức symbolic ${spec.varName}`;
    case 'function': return `Hàm ${spec.fn}`;
    case 'output': return 'Kết quả trong Command Window';
    case 'figure': return 'Thuộc tính figure';
    case 'surface': return 'Dữ liệu mặt vẽ';
    case 'ast': return `${spec.rule === 'notCalls' ? 'Không gọi' : spec.rule === 'calls' ? 'Gọi' : 'Dùng'} ${spec.names.join(', ')}`;
    case 'input': return 'Kết quả với các bộ dữ liệu nhập';
  }
}

const errorVerdicts: Record<EngineError['kind'], Verdict> = {
  syntax: 'syntax_error', runtime: 'runtime_error', timeout: 'timeout', internal: 'system_error',
};
const systemMessage = 'Đã xảy ra lỗi hệ thống khi chấm bài. Lượt nộp này không được tính.';

export function gradeProblem(problem: ProblemDef, code: string, files: Record<string, string> = {}): GradeResult {
  const start = Date.now();
  let output = '';
  const finish = (verdict: Verdict, score: number, checks: CheckResult[], message: string, tags: string[]): GradeResult =>
    ({ verdict, score, maxScore: 10, checks, message, errorTags: [...new Set(tags)], output,
      engineVersion: ENGINE_VERSION, durationMs: Date.now() - start });
  try {
    const { checks: specs } = problem;
    const weight = specs.reduce((sum, spec) => sum + spec.weight, 0);
    if (!Number.isFinite(weight) || weight <= 0 || specs.some(spec => spec.weight < 0)) return system();
    const inputs = specs.find(spec => spec.kind === 'input')?.inputSets[0];
    const model: Submission = { code: problem.solution, files: problem.solutionFiles, budgetMs: 5000, isModel: true };
    const expected = execute(model, inputs);
    requireRun(expected.result, true);
    const user: Submission = { code, files, budgetMs: 5000, isModel: false };
    const visible = execute(user);
    output = visible.result.output;
    const hiddenInput = Boolean(inputs?.length);
    let actual = visible;
    if (hiddenInput && visible.result.error?.tag === 'missing-input') {
      actual = execute(user, inputs);
      if (!actual.result.ok) {
        const error = actual.result.error;
        throw new GradingError({ kind: error?.kind ?? 'internal', tag: error?.tag,
          message: 'Code gặp lỗi ở một bộ dữ liệu nhập. Kiểm tra cách đọc và xử lý input.' });
      }
    } else requireRun(actual.result, false);
    const context: Context = { model, user, expected, actual, hiddenInput };
    let earnedWeight = 0;
    let firstRuntimeError: string | undefined;
    const checks = specs.map((spec): CheckResult => {
      const { tags, runtimeError, ...result } = compare(spec, context);
      if (runtimeError && !firstRuntimeError) firstRuntimeError = runtimeError;
      if (context.hiddenInput && ['value', 'matrix', 'symbolic', 'output', 'surface'].includes(spec.kind)) {
        delete result.expected;
        delete result.actual;
      }
      const maxScore = quarter(spec.weight / weight * 10);
      if (result.passed) earnedWeight += spec.weight;
      return { ...result, id: spec.id, kind: spec.kind, label: label(spec), score: result.passed ? maxScore : 0, maxScore,
        errorTags: result.passed ? [] : [...new Set([...(spec.tags ?? []), ...(tags ?? [])])] };
    });
    const failures = specs.filter((_, i) => !checks[i]!.passed);
    const tags = checks.flatMap(check => check.errorTags);
    if (!failures.length) return finish('accepted', 10, checks, 'Đúng rồi!', tags);
    const valuePassed = specs.every((spec, i) => spec.kind === 'ast' || spec.verdict === 'requirement' || checks[i]!.passed);
    const requirement = valuePassed && failures.some(spec => spec.verdict === 'requirement');
    // Chỉ bài đạt mọi tiêu chí mới được 10 điểm, kể cả khi tiêu chí yêu cầu bị trượt có trọng số 0.
    const score = Math.min(9.75, Math.max(earnedWeight > 0 ? 0.25 : 0, quarter(earnedWeight / weight * 10)));
    const detail = `Xem ${failures.length} tiêu chí chưa đạt bên dưới.`;
    if (requirement) return finish('requirement', score, checks, `Chưa đúng yêu cầu. ${detail}`, tags);
    if (!score && firstRuntimeError) return finish('runtime_error', 0, checks, firstRuntimeError, tags);
    if (!score) return finish('wrong', 0, checks, `Kết quả chưa đúng. ${detail}`, tags);
    return finish('partial', score, checks, `Gần được rồi: ${score}/10. ${detail}`, tags);
  } catch (error) {
    if (!(error instanceof GradingError)) return finish('system_error', 0, [], systemMessage, []);
    const verdict = errorVerdicts[error.engine.kind];
    return finish(verdict, 0, [], verdict === 'system_error' ? systemMessage : verdict === 'timeout' ? timeout.message : error.engine.message,
      error.engine.tag ? [error.engine.tag] : []);
  }
}
