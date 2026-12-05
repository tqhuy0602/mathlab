import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import * as nodeModule from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CheckKind, GradeResult, TOPICS } from '@mlab/schemas';
import { describe, expect, it } from 'vitest';
import { check, defineChecks, grade, loadProblems, type ProblemDef } from '../src';

const problemsDir = fileURLToPath(new URL('../../../content/problems/', import.meta.url));
const problems = await loadProblems(problemsDir);
const sample = (slug: string) => problems.find(problem => problem.slug === slug)!;
const problemFor = (solution: string, checks: ProblemDef['checks'], options: Partial<ProblemDef> = {}): ProblemDef => ({
  slug: 'test', number: 1, title: 'Kiểm thử', topic: 'basic', level: 1, source: 'Test', tags: [],
  starter: '', functionFiles: {}, statementMd: '', expectedMd: '', hints: ['', '', ''],
  solution, solutionFiles: {}, solutionMd: '', checks: defineChecks(checks), ...options,
});

describe('nạp nội dung', () => {
  it('reads frontmatter and sections, sorts by number, and imports check modules', () => {
    expect(problems.length).toBeGreaterThanOrEqual(140);
    expect(problems.map(p => p.number)).toEqual(problems.map((_, i) => i + 1));
    expect(new Set(problems.map(p => p.topic))).toEqual(new Set(TOPICS));
    expect(new Set(problems.map(p => p.level))).toEqual(new Set([1, 2, 3]));
    expect(new Set(problems.flatMap(p => p.checks.map(c => c.kind)))).toEqual(new Set(CheckKind.options));
    expect(sample('tong-chan').number).toBe(1);
    const p = sample('ucln');
    expect(p.number).toBe(14);
    expect(p.statementMd).toContain('thuật toán Euclid');
    expect(p.expectedMd).toBe('`ucln(12, 18)` trả về `6`.');
    expect(p.hints).toHaveLength(3);
    expect(p.hints[1]).toContain('mod');
    expect(p.solution).toBe('d = ucln(12, 18)');
    expect(p.solutionFiles['ucln.m']).toMatch(/^function /);
    expect(p.functionFiles['ucln.m']).toContain('d = 0');
    expect(p.solutionMd).toContain('Mỗi vòng');
    expect(p.checks[0]).toMatchObject({ kind: 'function', weight: 7, randomCases: 10 });
  });
  it('keeps headings inside Markdown fences and loads a function-only solution', async () => {
    const dir = await mkdtemp(join(problemsDir, '../../packages/checks/test/.load-'));
    try {
      await writeFile(join(dir, 'example.md'), [
        '---', 'slug: example', 'number: 3', 'title: Example', 'topic: func', 'level: 1', 'source: Fixture', '---',
        '## Đề bài', '~~~text', '## Gợi ý 1', '~~~', 'Vẫn ở đề bài.', '## Gợi ý 1', 'Gợi ý thật.',
        '## Lời giải', '~~~matlab', '% file: example.m', 'function y=example(x)', 'y=x+1;', 'end', '~~~',
      ].join('\n'));
      await writeFile(join(dir, 'example.check.ts'), 'export default [{kind:"function",id:"example",fn:"example",weight:1,cases:[[3]]}];');
      const [problem] = await loadProblems(dir);
      expect(problem?.statementMd).toContain('Vẫn ở đề bài.');
      expect(problem?.hints[0]).toBe('Gợi ý thật.');
      expect(problem?.solution).toBe('');
      expect(problem?.solutionFiles['example.m']).toContain('function y=example');
      expect(grade(problem!, '', problem!.solutionFiles).verdict).toBe('accepted');
    } finally { await rm(dir, { recursive: true, force: true }); }
  });
  it('creates JSON-safe specifications with stable and distinct ids', () => {
    const entries = defineChecks([check.value('S', { weight: 2, label: 'Tổng' }), check.value('T', { weight: 1 }),
      check.value('S', { weight: 1 }), check.ast.notCalls(['sum'], { weight: 0, verdict: 'requirement' })]);
    expect(new Set(entries.map(x => x.id)).size).toBe(4);
    expect(JSON.parse(JSON.stringify(entries))).toEqual(entries);
    expect(entries[0]).toMatchObject({ kind: 'value', varName: 'S', label: 'Tổng' });
  });
  it.skipIf(!nodeModule.registerHooks)('loads all problem files from the API runtime using tsx', () => {
    const cwd = fileURLToPath(new URL('../../../apps/api/', import.meta.url));
    const output = execFileSync(process.execPath, ['--import', 'tsx', '--input-type=module', '-e',
      'import { loadProblems } from "@mlab/checks"; const problems = await loadProblems(process.argv[1]); console.log(problems.map(p => p.slug).join(","));',
      problemsDir], { cwd, encoding: 'utf8' });
    expect(output.trim().split(',')).toEqual(problems.map(p => p.slug));
  });
});

describe('bài mẫu', () => {
  it.each(problems)('accepts the reference solution for $slug', p => {
    const result = grade(p, p.solution, p.solutionFiles);
    expect(GradeResult.parse(result)).toMatchObject({ verdict: 'accepted', score: 10, message: 'Đúng rồi!' });
    expect(result.checks.every(c => c.passed)).toBe(true);
  });
  it.each(problems)('rejects the starter for $slug', p => {
    const result = grade(p, p.starter, p.functionFiles);
    expect(result.score).toBeLessThan(10);
    expect(result.verdict).not.toBe('system_error');
  });
  it('awards partial credit for a loop with the wrong upper bound', () => {
    const result = grade(sample('tong-chan'), 'S=0; for k=2:2:100; S=S+k; end;');
    expect(result).toMatchObject({ verdict: 'partial', score: 3, message: 'Gần được rồi: 3/10. Xem 1 tiêu chí chưa đạt bên dưới.' });
    expect(result.checks[0]).toMatchObject({ passed: false, expected: '2450', actual: '2550', score: 0, maxScore: 7 });
  });
  it('detects a banned builtin when the resulting sum is right', () => {
    const result = grade(sample('tong-chan'), 'S=sum(2:2:98);');
    expect(result).toMatchObject({ verdict: 'requirement', score: 7, errorTags: ['missing-for'] });
    expect(result.checks[2]).toMatchObject({ passed: false, maxScore: 0 });
  });
  it('inspects the AST of submitted files for loops and banned calls', () => {
    const p = sample('ucln');
    const result = grade(p, p.starter, { 'ucln.m': 'function d=ucln(a,b)\n% while and gcd in comment\n d = gcd(a,b);\nend' });
    expect(result).toMatchObject({ verdict: 'requirement', score: 7 });
    expect(result.checks.map(c => c.passed)).toEqual([true,false,false]);
  });
  it('reports the main script runtime error when the submission omits the starter function file', () => {
    const result = grade(sample('ucln'), 'a = 12;\nd = ucln(a, 18);');
    expect(result).toMatchObject({
      verdict: 'runtime_error', score: 0, errorTags: ['undefined-variable'],
      message: 'Dòng 2: không tìm thấy biến hoặc hàm `ucln`. Kiểm tra lại tên hoặc khai báo trước khi dùng.',
    });
  });
  it('reports the submitted function filename and line for a syntax error', () => {
    const p = sample('ucln');
    const result = grade(p, p.starter, { 'ucln.m': 'function d=ucln(a,b)\na=1;\nd = );\nend' });
    expect(result).toMatchObject({
      verdict: 'syntax_error', score: 0, message: 'ucln.m, dòng 3: cần biểu thức MATLAB hợp lệ.',
    });
  });
  it('ignores text and comments when checking usage', () => {
    const result = grade(sample('tong-chan'), "S=2450; text='for k=1:2;sum(1:2);end'; % for sum\n%{\nfor sum\n%}");
    expect(result).toMatchObject({ verdict: 'partial', score: 7, errorTags: ['missing-for'] });
    expect(result.checks.map(c => c.passed)).toEqual([true,false,true]);
  });
  it('does not count indexing into a variable with the same name as a builtin', () => {
    const result = grade(sample('tong-chan'), 'sum=[2450]; S=sum(1); for k=1:1; end');
    expect(result.verdict).toBe('accepted');
  });
  it('detects an invoked named handle to a forbidden builtin', () => {
    const result = grade(sample('tong-chan'), 'f=@sum; S=f(2:2:98); for k=1:1; end');
    expect(result.verdict).toBe('requirement');
  });
});

describe('tiêu chí và verdict', () => {
  it('compares matrix shape, values, and tolerance', () => {
    const p = problemFor('A=[1 2;3 4];', [check.matrix('A', { weight: 1, tol: 0.0001 })]);
    expect(grade(p, 'A=[1 2;3 4.00005];').verdict).toBe('accepted');
    expect(grade(p, 'A=[1 3 2 4];')).toMatchObject({ verdict: 'wrong', errorTags: ['dimension-mismatch'] });
    expect(grade(p, 'A=[1 2;3 4.001];').verdict).toBe('wrong');
  });
  it('rounds scores to a quarter and accepts a perfect submission at 10', () => {
    const p = problemFor('a=1;b=2;c=3;', [check.value('a',{ weight: 3 }),check.value('b',{ weight: 2 }),check.value('c',{ weight: 6 })]);
    const result = grade(p, 'a=1;b=2;c=0;');
    expect(result.score).toBe(4.5);
    expect(result.checks.map(c => c.maxScore)).toEqual([2.75,1.75,5.5]);
    expect(grade(p, p.solution)).toMatchObject({ verdict: 'accepted', score: 10 });
  });
  it('preserves a zero-weight requirement with full numeric results', () => {
    const p = problemFor('x=1; for i=1;end;', [check.value('x',{ weight: 1 }),check.ast.uses('for',{ weight: 0, verdict: 'requirement' })]);
    expect(grade(p, 'x=1;')).toMatchObject({ verdict: 'requirement', score: 9.75 });
    expect(grade(p, 'x=2;')).toMatchObject({ verdict: 'wrong', score: 0 });
  });
  it('caps a requirement failure at 9.75 when rounding its earned score would give 10', () => {
    const p = problemFor('x=1; for i=1;end;', [
      check.value('x', { weight: 99 }), check.ast.uses('for', { weight: 1, verdict: 'requirement' }),
    ]);
    expect(grade(p, 'x=1;')).toMatchObject({ verdict: 'requirement', score: 9.75 });
    expect(grade(p, p.solution)).toMatchObject({ verdict: 'accepted', score: 10 });
  });
  it('compares named functions after both fixed and deterministic random cases', () => {
    const fixed = [[1,2], [3,4]];
    const p = problemFor('function d=f(a,b)\nd=a+b;\nend', [check.fn('f',fixed,{ weight: 1, randomCases: 10 })]);
    const source = 'function d=f(a,b)\nif a<4;d=a+b;else;d=0;end\nend';
    const result = grade(p, source);
    expect(result).toMatchObject({ verdict: 'wrong', checks: [{ label: 'Hàm f', expected: '12/12 bộ kiểm thử đúng' }] });
    expect(grade(p, source).checks).toEqual(result.checks);
    expect(grade(p, p.solution).verdict).toBe('accepted');
  });
  it('runs function tests with several outputs, numeric matrix arguments and explicit strings', () => {
    const p = problemFor("function [a,b]=f(A,s)\na=sum(A,'all');b=upper(s);end",
      [check.fn('f', [[[[1,2],[3,4]], 'matlab']], { weight: 1, nargout: 2 })]);
    expect(grade(p, p.solution).verdict).toBe('accepted');
    expect(grade(p, 'function [a,b]=f(A,s);a=10;b=s;end').verdict).toBe('wrong');
  });
  it('uses the fixed case arity for random cases when the function has optional parameters', () => {
    const p = problemFor('function d=f(a,b); d=a; if nargin==2; d=a+b; end; end',
      [check.fn('f', [[2]], { weight: 1, randomCases: 8 })]);
    expect(grade(p, 'function d=f(a); d=a; end').verdict).toBe('accepted');
  });
  it('keeps hidden function input values out of the error message', () => {
    const p = problemFor('function d=f(a); d=a; end', [check.fn('f', [[911]], { weight: 1 })]);
    const result = grade(p, 'function d=f(a); error(num2str(a)); end');
    expect(result.verdict).toBe('runtime_error');
    expect(result.message).not.toContain('911');
  });
  it('preserves partial credit when a function check hits a runtime error in a multi-check problem', () => {
    const p = sample('ucln');
    const result = grade(p, 'd = ucln(12, 18);', {
      'ucln.m': 'function d = ucln(a, b)\nwhile b > 0\n  if a == 12\n    d = 6; b = 0;\n  else\n    d = unknown_var_xyz;\n  end\nend\nend',
    });
    expect(result.verdict).toBe('partial');
    expect(result.score).toBe(3);
    expect(result.checks).toHaveLength(3);
    expect(result.checks[0]!.passed).toBe(false);
    expect(result.checks[1]!.passed).toBe(true);
  });
  it('classifies infinite recursion as runtime_error instead of 5s while-loop timeout', () => {
    const p = sample('ucln');
    const result = grade(p, 'd = ucln(12, 18);', {
      'ucln.m': 'function d = ucln(a, b)\nd = ucln(a, b);\nend',
    });
    expect(result.verdict).toBe('runtime_error');
    expect(result.message).toContain('đệ quy quá sâu');
    expect(result.message).not.toContain('while');
  });
  it('uses the same seeded rand and randn values in both executions', () => {
    const p = problemFor('A=[rand(1,3),randn(1,3)];', [check.matrix('A', { weight: 1 })]);
    expect(grade(p, p.solution).score).toBe(10);
  });
  it('normalizes whitespace and detects stray unsuppressed output', () => {
    const p = problemFor("fprintf('a  b\\n');", [check.output({ weight: 1 })]);
    expect(grade(p, "fprintf(' a\\t b  \\n\\n');").verdict).toBe('accepted');
    expect(grade(p, "x=2\nfprintf('a b\\n');")).toMatchObject({ verdict: 'wrong', errorTags: ['missing-semicolon-output'] });
  });
  it('compares plot counts, colors, line styles and labels', () => {
    const p = problemFor("plot(1:3,2:4,'r--'); grid on; xlabel('x'); legend('f');",
      [check.figure({ figures: 1, lines: 1, colors: ['r'], lineStyles: ['--'], xlabel: true, ylabel: false, grid: true, legend: true }, { weight: 1 })]);
    expect(grade(p, p.solution).verdict).toBe('accepted');
    const result = grade(p, "plot(1:3,2:4,'r-'); grid on; legend('f');");
    expect(result).toMatchObject({ verdict: 'wrong', errorTags: ['missing-label','wrong-linestyle'] });
  });
  it('uses the sample figure properties when no constraints are explicit', () => {
    const p = problemFor('figure(2); subplot(1,2,1); plot(1:2); subplot(1,2,2); bar(1:2);', [check.figure({}, { weight: 1 })]);
    expect(grade(p, p.solution).verdict).toBe('accepted');
    expect(grade(p, 'plot(1:2);').verdict).toBe('wrong');
  });
  it('samples the numeric surface data deterministically', () => {
    const setup = '[X,Y]=meshgrid(1:4,1:3);';
    const p = problemFor(setup+'surf(X,Y,X.^2+Y);', [check.surface({ weight: 1, samples: 12 })]);
    expect(grade(p, p.solution).verdict).toBe('accepted');
    expect(grade(p, setup+'mesh(X,Y,X.^2+Y);').verdict).toBe('accepted');
    expect(grade(p, setup+'surf(X,Y,X.^2+Y+1);').verdict).toBe('wrong');
    expect(grade(p, setup+'plot(1:4);').errorTags).toContain('meshgrid-missing');
  });
  it('compares equivalent symbolic expressions at ten seeded points', () => {
    const p = problemFor('syms x; f=(x+1)^2;', [check.symbolic('f', { weight: 1, points: 10 })]);
    expect(grade(p, 'syms x; f=x^2+2*x+1;').verdict).toBe('accepted');
    expect(grade(p, 'syms x; f=x^2+2*x;').verdict).toBe('wrong');
    expect(grade(p, 'x=2;').errorTags).toContain('symbolic-not-declared');
  });
  it('runs all hidden input sets and grades results independently of the first run', () => {
    const p = problemFor("a=input('a: '); b=input('b: '); z=a*b;",
      [check.input([['2','3'],['0','4'],['5','2']], ['z'], { weight: 1 })]);
    expect(grade(p, p.solution)).toMatchObject({ verdict: 'accepted', output: 'a: ' });
    expect(grade(p, "a=input('a: '); b=input('b: '); z=6;")).toMatchObject({
      verdict: 'wrong', checks: [{ actual: '1 bộ dữ liệu đúng' }],
    });
  });
  it('keeps hidden input values out of visible output and mismatch details', () => {
    const p = problemFor("x=input('n: '); disp(x);", [check.output({ weight: 1 }),
      check.input([['911']], ['x'], { weight: 1 })]);
    const result = grade(p, "x=input('n: '); disp(x+1);");
    expect(result).toMatchObject({ verdict: 'partial', output: 'n: ' });
    expect(JSON.stringify(result)).not.toContain('911');
    expect(JSON.stringify(result)).not.toContain('912');
  });
  it('distinguishes AST calls and forbids on the AST', () => {
    const p = problemFor('x=abs(-1);', [check.ast.calls(['abs'],{ weight: 1 }),check.ast.notCalls(['max'],{ weight: 0, verdict: 'requirement' })]);
    expect(grade(p, 'x=abs(-1);').verdict).toBe('accepted');
    expect(grade(p, 'x=abs(-1)+max(1,1);').verdict).toBe('requirement');
    expect(grade(p, 'abs=[1 2]; x=abs(1);').verdict).toBe('wrong');
  });
  it.each([
    ['for k=1:2\n x=k;', 'syntax_error'],
    ['x=unknown;', 'runtime_error'],
    ['while true;end', 'timeout'],
  ])('classifies engine errors for %s', (source, verdict) => {
    const p = problemFor('x=1;', [check.value('x', { weight: 1 })]);
    expect(grade(p, source)).toMatchObject({ verdict, score: 0 });
  });
  it('returns system errors when a reference is invalid or missing required values', () => {
    expect(grade(problemFor('x=missing;', [check.value('x', { weight: 1 })]), 'x=1;').verdict).toBe('system_error');
    expect(grade(problemFor('x=1;', [check.value('y', { weight: 1 })]), 'y=1;').verdict).toBe('system_error');
  });
});
