import { describe, expect, it } from 'vitest';
import { createSession, run, type MValue, type RunOptions, type RunResult } from '../src';

export const numberValue = (value: number): MValue => ({ type: 'double', rows: 1, cols: 1, data: [value] });

function successful(source: string, options?: RunOptions): RunResult {
  const result = run(source, options);
  expect(result.error, source).toBeUndefined();
  expect(result.ok).toBe(true);
  return result;
}
function value(result: RunResult, name = 'x'): MValue | undefined {
  return result.workspace.find(v => v.name === name)?.value;
}

describe('evaluator', () => {
  it.each<[string, number | number[]]>([
    ['2+3*4', 14], ['(2+3)*4', 20], ['-2^2', -4], ['2^-2', 0.25], ['2^3^2', 64],
    ['3-4+5', 4], ['(3/2)*4', 6], ['2 \\ 8', 4], ['[8 12].\\[16 36]', [2, 3]],
    ['1:3', [1, 2, 3]], ['5:-2:1', [5, 3, 1]], ['0:0.1:0.3', [0, 0.1, 0.2, 0.3]],
    ['[1 2].*[3 4]', [3, 8]], ['[1 2]./[2 4]', [0.5, 0.5]], ['[1 2].^3', [1, 8]],
    ['[1 2; 3 4]*[1; 2]', [5, 11]], ['[2 0; 0 4]\\[4; 8]', [2, 2]], ['[4 8]/[2 0; 0 4]', [2, 2]],
    ['[2 0; 0 4]^-1', [0.5, 0, 0, 0.25]], ["[1 2;3 4]'", [1, 2, 3, 4]],
    ['[1;2] + [10 20]', [11, 12, 21, 22]], ['[1 -2 3] + [3 2 1]', [4, 0, 4]],
  ])('evaluates %s', (expression, expected) => {
    expect(value(successful('x = ' + expression + ';'))).toMatchObject({ type: 'double', data: Array.isArray(expected) ? expected : [expected] });
  });

  it.each<[string, boolean[]]>([
    ['[1 2 3] >= 2', [false, true, true]], ['2 <= 1', [false]], ['1 < 2', [true]],
    ['2 > 1', [true]], ['[1 2] ~= 2', [true, false]], ['1 == 1', [true]],
    ['[1 0] & [1 2]', [true, false]], ['[0 1] | [1 0]', [true, true]], ['~[0 1]', [true, false]],
    ['false && missing()', [false]], ['true || missing()', [true]], ['false || true', [true]],
  ])('evaluates logic %s', (expression, expected) => {
    expect(value(successful('x=' + expression + ';'))).toMatchObject({ type: 'logical', data: expected });
  });

  it('stores values column-major and supports end per dimension', () => {
    const result = successful('A=[1 2 3;4 5 6]; b=A(end-1); c=A(end,end-1); d=A(:); e=A(1,2:end);');
    expect(value(result, 'A')).toEqual({ type: 'double', rows: 2, cols: 3, data: [1, 4, 2, 5, 3, 6] });
    expect(value(result, 'b')).toEqual(numberValue(3));
    expect(value(result, 'c')).toEqual(numberValue(5));
    expect(value(result, 'd')).toMatchObject({ rows: 6, cols: 1, data: [1, 4, 2, 5, 3, 6] });
    expect(value(result, 'e')).toMatchObject({ rows: 1, cols: 2, data: [2, 3] });
  });
  it('uses an index range, vector orientation and logical masks', () => {
    const result = successful('A=[1 2 3 4]; x=A([4;2]); y=A(A>2); z=A(2:2:4);');
    expect(value(result)).toMatchObject({ rows: 1, cols: 2, data: [4, 2] });
    expect(value(result, 'y')).toMatchObject({ rows: 1, cols: 2, data: [3, 4] });
    expect(value(result, 'z')).toMatchObject({ data: [2, 4] });
  });
  it('grows indexed matrices and leaves copies unchanged', () => {
    const result = successful('A=[1 2]; B=A; A(2,3)=9; b(4)=5; A(:,1)=4; A(end+1)=7;');
    expect(value(result, 'A')).toMatchObject({ rows: 2, cols: 4, data: [4, 4, 2, 0, 0, 9, 7, 0] });
    expect(value(result, 'B')).toMatchObject({ rows: 1, cols: 2, data: [1, 2] });
    expect(value(result, 'b')).toMatchObject({ data: [0, 0, 0, 5] });
  });
  it('assigns and deletes complete columns or rows', () => {
    const result = successful('x(:,1)=[1;2]; x(:,2)=[3;4]; x(:,1)=[]; x(1,:)=[];');
    expect(value(result)).toEqual(numberValue(4));
  });
  it('handles cell contents, cell slicing and cell growth', () => {
    const result = successful("C={1,'a';[2 3],4}; a=C{2,1}; b=C(:,2); C{3,2}='b'; [c,d]=C{1:2};");
    expect(value(result, 'a')).toMatchObject({ data: [2, 3] });
    expect(value(result, 'b')).toMatchObject({ type: 'cell', rows: 2, cols: 1, items: [{ text: 'a' }, { data: [4] }] });
    expect(value(result, 'C')).toMatchObject({ rows: 3, cols: 2 });
    expect(value(result, 'c')).toEqual(numberValue(1));
    expect(value(result, 'd')).toMatchObject({ data: [2, 3] });
  });
  it('assigns nested struct fields using literal and dynamic names', () => {
    const result = successful("S.a.b=3; S.('c')=[4 9]; S.c(2)=5; x=S.a.b+S.c(end);");
    expect(value(result)).toEqual(numberValue(8));
    expect(value(result, 'S')).toMatchObject({ type: 'struct', fields: { a: { fields: { b: { data: [3] } } } } });
  });
  it('evaluates elseif and non-scalar if conditions', () => {
    const result = successful('if [1 0]; x=1; elseif [2 3]; x=2; else; x=3; end');
    expect(value(result)).toEqual(numberValue(2));
  });
  it('executes only the selected switch case and supports cell case labels', () => {
    expect(value(successful("switch 'go';case 'stop';x=1;case {'go','start'};x=2;otherwise;x=3;end"))).toEqual(numberValue(2));
    expect(value(successful('switch 0;case 1;x=1;otherwise;x=3;end'))).toEqual(numberValue(3));
  });
  it('handles loops, continue and break at the innermost level', () => {
    const result = successful('x=0; for k=1:5; if k==2;continue;end; j=0; while true; j=j+1; if j==2;break;end; x=x+k;end; end');
    expect(value(result)).toEqual(numberValue(13));
  });
  it('iterates over matrix columns and does zero iterations over []', () => {
    expect(value(successful('x=0; for c=[2 4;3 8]; x=x+c(2); end; for d=[]; x=-1; end;'))).toEqual(numberValue(11));
  });
  it('uses early return in scripts and in functions', () => {
    expect(value(successful('x=f(0); return; x=99;\nfunction a=f(x)\na=5; if x==0;return;end; a=x;\nend'))).toEqual(numberValue(5));
  });
  it('supports recursive local functions, scope isolation and return values', () => {
    const result = successful('x=fact(6); n=8;\nfunction y=fact(n)\nif n<2; y=1; else; y=n*fact(n-1); end\nend');
    expect(value(result)).toEqual(numberValue(720));
    expect(value(result, 'n')).toEqual(numberValue(8));
    expect(value(result, 'y')).toBeUndefined();
  });
  it('keeps helper functions private to their file', () => {
    const files = { 'myfun.m': 'function y=myfun(a)\ny=helper(a);\nend\nfunction y=helper(x)\ny=x+1;\nend' };
    expect(value(successful('x=myfun(4);', { files }))).toEqual(numberValue(5));
    expect(run('helper(4)', { files }).error?.tag).toBe('undefined-variable');
  });
  it('tracks nargin and nargout and allows a discarded output', () => {
    const source = '[x,~,z] = f(2); y=f(2,3);\nfunction [a,b,c] = f(x,y)\na=nargin; b=x; c=nargout; if nargin==2;a=a+y;end\nend';
    const result = successful(source);
    expect(value(result)).toEqual(numberValue(1));
    expect(value(result, 'y')).toEqual(numberValue(5));
    expect(value(result, 'z')).toEqual(numberValue(3));
  });
  it('handles functions without outputs in expression statements', () => {
    const result = successful("f();\nfunction f()\ndisp('ok')\nend");
    expect(result.output).toBe('ok\n');
    expect(value(result, 'ans')).toBeUndefined();
  });
  it('captures anonymous inputs by value and supports named handles', () => {
    const result = successful('a=4; f=@(b) a*b; a=5; p=@abs; x=f(p(-3));');
    expect(value(result)).toEqual(numberValue(12));
    expect(value(result, 'f')).toMatchObject({ type: 'function_handle', text: '@(b) a*b' });
  });
  it('supports complex literals, multiplication and both transposes', () => {
    const result = successful("x=(2+3i)*(1-2i); y=[1,2i]'; z=[1,2i].';");
    expect(value(result)).toMatchObject({ data: [8], imag: [-1] });
    expect(value(result, 'y')).toMatchObject({ rows: 2, cols: 1, imag: [-0, -2] });
    expect(value(result, 'z')).toMatchObject({ rows: 2, cols: 1, imag: [0, 2] });
  });
  it('keeps workspace, format and plots across session runs', () => {
    const session = createSession();
    expect(session.run('x=2; format bank; plot(1:3);').ok).toBe(true);
    const result = session.run('y=x+1');
    expect(value(result, 'y')).toEqual(numberValue(3));
    expect(result.output).toContain('3.00');
    expect(result.figures).toHaveLength(1);
    expect(session.getWorkspace()).toMatchObject([{ name: 'x', size: '1x1', className: 'double' }, { name: 'y' }]);
    session.reset();
    expect(session.getWorkspace()).toEqual([]);
    expect(session.run('').figures).toEqual([]);
  });
  it('supports direct Session.callFunction, including files passed on that call', () => {
    const session = createSession();
    const result = session.callFunction('f', [numberValue(4)], 2, { files: { 'f.m': 'function [a,b]=f(x)\na=x; b=x+1;\nend' } });
    expect(result).toEqual({ ok: true, outputs: [numberValue(4), numberValue(5)] });
    expect(session.callFunction('f', [numberValue(7)], 0)).toEqual({ ok: true, outputs: [] });
  });
  it('short-circuits on the step budget', () => {
    expect(run('while 1; end', { maxSteps: 150 }).error?.kind).toBe('timeout');
  });
  it('stops when the time budget expires', () => {
    expect(run('while 1; end', { timeoutMs: 1 }).error?.kind).toBe('timeout');
  });
  it('limits recursive calls with a runtime stack-overflow error and recovers cleanly', () => {
    const session = createSession();
    const res = session.run('x=f(1); function y=f(x); y=f(x); end');
    expect(res.error?.kind).toBe('runtime');
    expect(res.error?.tag).toBe('stack-overflow');
    expect(res.error?.message).toContain('đệ quy quá sâu');
    // callDepth phải được giải phóng để các lệnh tiếp theo trên cùng session chạy bình thường
    expect(session.run('z = 1 + 2;').ok).toBe(true);
  });
  it('reports matrix multiplication with a dot-operator suggestion', () => {
    expect(run('x=1:5;\ny=1:5;\n\nz=x*y;').error).toEqual({ kind: 'runtime', pos: { line: 4, col: 4 }, tag: 'dot-operator',
      message: 'Dòng 4: `x*y` nhân ma trận 1×5 với 1×5 nên không khớp kích thước. Muốn nhân từng phần tử thì dùng `x.*y`.' });
  });
  it.each([
    ['a=A(0)', 'undefined-variable'], ['A=1; b=A(0);', 'wrong-index'], ['A=1; b=A(2);', 'wrong-index'],
    ['A=1; b=A(1.5);', 'wrong-index'], ['A=[1 2 3]; b=A(true(1),4);', 'wrong-index'],
    ['a=ones(100000,100000);', 'array-too-large'], ['a=ones(-1);', 'dimension-mismatch'],
    ['[a,b]=sin(0);', 'output-count'], ['a=[1 2;3];', 'dimension-mismatch'],
  ])('tags errors for %s', (source, tag) => {
    expect(run(source).error).toMatchObject({ kind: 'runtime', tag });
  });
});
