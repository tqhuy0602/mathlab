import { describe, expect, it } from 'vitest';
import { builtinDocs, run, type MValue, type RunOptions, type RunResult } from '../src';

function runOk(code: string, options?: RunOptions): RunResult {
  const result = run(code, options);
  expect(result.error, code).toBeUndefined();
  expect(result.ok).toBe(true);
  return result;
}
function pick(result: RunResult, name = 'x'): MValue | undefined {
  return result.workspace.find(x => x.name === name)?.value;
}
function numbers(result: RunResult, name = 'x'): number[] {
  const value = pick(result, name);
  expect(value?.type).toBe('double');
  return (value as Extract<MValue, { type: 'double' }>).data;
}

describe('builtins toán và ma trận', () => {
  it.each<[string, number[]]>([
    ['abs([-2 0 3])', [2, 0, 3]], ['sqrt([4 9])', [2, 3]], ['exp(0)', [1]], ['log(1)', [0]], ['log10(1000)', [3]],
    ['sin(pi/2)', [1]], ['cos(0)', [1]], ['tan(0)', [0]], ['asin(1)', [Math.PI / 2]], ['acos(1)', [0]],
    ['atan(1)', [Math.PI / 4]], ['atan2(1,0)', [Math.PI / 2]], ['round([-1.5 1.5])', [-2, 2]],
    ['floor([-1.2 1.2])', [-2, 1]], ['ceil([-1.2 1.2])', [-1, 2]], ['fix([-1.2 1.2])', [-1, 1]],
    ['mod(-5,3)', [1]], ['rem(-5,3)', [-2]], ['sign([-1 0 5])', [-1, 0, 1]],
    ['factorial([0 5])', [1, 120]], ['nchoosek(5,2)', [10]], ['nchoosek([1 2 3],2)', [1,1,2,2,3,3]],
    ['gcd([18 24],12)', [6, 12]], ['lcm(6,8)', [24]], ['primes(11)', [2,3,5,7,11]],
    ['zeros(2,3)', [0,0,0,0,0,0]], ['ones([2 2])', [1,1,1,1]], ['eye(2,3)', [1,0,0,1,0,0]],
    ['linspace(0,2,5)', [0,0.5,1,1.5,2]], ['linspace(1,9,1)', [9]], ['length([1;2;3])', [3]],
    ['length([])', [0]], ['numel([1 2;3 4])', [4]], ['size([1 2;3 4],3)', [1]],
    ['sum([1 2;3 4])', [4,6]], ["sum([1 2;3 4],'all')", [10]], ['sum([],1)', []],
    ['prod([1 2;3 4],2)', [2,12]], ['cumsum([1 2;3 4],2)', [1,3,3,7]], ['cumprod([1 2 3])', [1,2,6]],
    ['mean([1 2;3 4])', [2,3]], ['median([4 2 1 3])', [2.5]], ['max([2 3],[3 1])', [3,3]],
    ['min([3 2 NaN])', [2]], ['sort([3 1 2])', [1,2,3]], ['find([0 1;2 0])', [2,3]],
    ['reshape(1:6,2,[])', [1,2,3,4,5,6]], ['repmat([1 2],2,2)', [1,1,2,2,1,1,2,2]],
    ['diag([1 2])', [1,0,0,2]], ['diag([1 2;3 4],1)', [2]], ['inv([2 0;0 4])', [0.5,0,0,0.25]],
    ['det([1 2;3 4])', [-2]], ['rank([1 2;2 4])', [1]], ['trace([1 2;3 4])', [5]],
    ['transpose([1 2;3 4])', [1,2,3,4]], ['fliplr([1 2;3 4])', [2,4,1,3]], ['flipud([1 2;3 4])', [3,1,4,2]],
    ['norm([3 4])', [5]], ['dot([1 2 3],[4;5;6])', [32]], ['cross([1 0 0],[0 1 0])', [0,0,1]],
    ['kron([1 2],eye(2))', [1,0,0,1,2,0,0,2]], ["unique([3 1 3 2],'stable')", [3,1,2]],
  ])('evaluates %s', (expression, expected) => {
    const found = numbers(runOk('x=' + expression + ';'));
    expect(found).toHaveLength(expected.length);
    for (const [i, item] of expected.entries()) expect(found[i]).toBeCloseTo(item, 11);
  });

  it.each<[string, boolean[]]>([
    ['isprime([0 1 2 3 4 11])', [false,false,true,true,false,true]],
    ['any([0 0;1 0])', [true,false]], ['all([1 0;1 1])', [true,false]], ['isempty([])', [true]],
    ['isnumeric(1)', [true]], ["ischar('a')", [true]], ['islogical(true)', [true]],
    ['isequal({1, true}, {1, 2>1})', [true]], ['isnan(str2double("no"))', [true]],
  ])('checks predicates %s', (expression, expected) => {
    expect(pick(runOk('x=' + expression + ';'))).toMatchObject({ type: 'logical', data: expected });
  });

  it('returns multiple sizes, maxima, sorted indices, find subscripts and unique mappings', () => {
    const result = runOk('[r,c,d]=size(ones(2,3)); [m,i]=max([4 1;3 9]); [s,j]=sort([3 1 2]); [u,v,z]=find([0 5;7 0]); [p,~,q]=unique([2 1 2]);');
    const expected = { r: [2], c: [3], d: [1], m: [4,9], i: [1,2], s: [1,2,3], j: [2,3,1],
      u: [2,1], v: [1,2], z: [7,5], p: [1,2], q: [2,1,2] };
    for (const [name, data] of Object.entries(expected)) expect(numbers(result, name)).toEqual(data);
  });
  it('returns repeatable rand, randi and randn for the same seed', () => {
    const code = 'a=rand(3); b=randi([-2 2],2,3); x=randn(4);';
    const a = runOk(code, { seed: 123 }), b = runOk(code, { seed: 123 }), c = runOk(code, { seed: 124 });
    expect(a.workspace).toEqual(b.workspace);
    expect(a.workspace).not.toEqual(c.workspace);
    expect(numbers(a, 'a').every(x => x >= 0 && x < 1)).toBe(true);
    expect(numbers(a, 'b').every(x => Number.isInteger(x) && x >= -2 && x <= 2)).toBe(true);
    expect(numbers(a).every(Number.isFinite)).toBe(true);
  });
  it('restarts the generator including its cached normal value', () => {
    const result = runOk('rng(9); a=randn(); rng(9); x=randn();');
    expect(numbers(result, 'a')).toEqual(numbers(result));
  });
});

describe('Command Window và chuỗi', () => {
  it('prints MATLAB assignments and ans and respects semicolons', () => {
    expect(runOk('x=5\ny=7; x+1\nS=2450').output).toBe('x =\n\n     5\n\nans =\n\n     6\n\nS =\n\n        2450\n\n');
  });
  it('aligns matrix columns and displays short format', () => {
    const result = runOk('format short; a = [1 10; 500 -2]; a\nx=[1 pi]');
    const lines = result.output.split('\n');
    expect(lines[2]!.indexOf('10') + 1).toBe(lines[3]!.indexOf('-2') + 1);
    expect(result.output).toContain('1.0000');
    expect(result.output).toContain('3.1416');
  });
  it.each([
    ['x = 10', 'x =\n\n    10\n\n'],
    ['x = 100', 'x =\n\n   100\n\n'],
    ['x = -7', 'x =\n\n    -7\n\n'],
    ['x = 5', 'x =\n\n     5\n\n'],
    ['x = 1e6', 'x =\n\n     1000000\n\n'],
    ['x = [1 10 100]', 'x =\n\n     1    10   100\n\n'],
    ['x = 12345.678', 'x =\n\n   1.2346e+04\n\n'],
    ['x = 123456.78', 'x =\n\n   1.2346e+05\n\n'],
    ['x = 1e-5', 'x =\n\n   1.0000e-05\n\n'],
    ['x = 1e-3', 'x =\n\n    0.0010\n\n'],
    ['x = [1 1000.5]', 'x =\n\n   1.0e+03 *\n\n    0.0010    1.0005\n\n'],
    ['x = [1e-6 0.001]', 'x =\n\n   1.0e-03 *\n\n    0.0010    1.0000\n\n'],
    ["s = 'abcd'", "s =\n\n    'abcd'\n\n"],
    ["disp('hi')", 'hi\n'],
    ['b = 3>2', 'b =\n\n  logical\n\n   1\n\n'],
    ['b = [true false]', 'b =\n\n  1×2 logical array\n\n   1   0\n\n'],
    ['y = 1:0', 'y =\n\n  1×0 empty double row vector\n\n'],
    ['x = zeros(0,3)', 'x =\n\n  0×3 empty double matrix\n\n'],
    ['x = zeros(0,1)', 'x =\n\n  0×1 empty double column vector\n\n'],
    ['z = 3 + 4i', 'z =\n\n   3.0000 + 4.0000i\n\n'],
  ])('prints the exact short-format output for %s', (source, expected) => {
    expect(runOk('format short; ' + source).output).toBe(expected);
  });
  it('supports long, compact, scientific and bank format', () => {
    const result = runOk('format long; x=pi\nformat compact;format short e; y=1000\nformat bank; z=1.1');
    expect(result.output).toContain('3.141592653589793');
    expect(result.output).toMatch(/y =\n\s+1\.0000e\+03\nz =\n\s+1\.10/);
  });
  it('supports disp, sprintf and fprintf with formats over matrices', () => {
    const result = runOk("disp('hello'); n=fprintf('%03d\\n',[1 2;3 4]); x=sprintf('%+6.2f %s %%',3.1,'kg');");
    expect(result.output).toBe('hello\n001\n003\n002\n004\n');
    expect(numbers(result, 'n')).toEqual([16]);
    expect(pick(result)).toMatchObject({ text: ' +3.10 kg %' });
  });
  it('handles quoted content, strsplit, strrep, upper, lower, strcat and length', () => {
    const result = runOk("C=strsplit('a,b,,c',','); a=length(C); x=strcat(upper(C{1}),lower(\"B\"),strrep('p-p','p','q'));");
    expect(numbers(result, 'a')).toEqual([3]);
    expect(pick(result)).toMatchObject({ type: 'char', text: 'Abq-q' });
  });
  it('converts numeric expressions, strings and complex values', () => {
    const result = runOk("x=str2num('1 2; 3 4'); y=str2double('2 - 3i'); z=num2str(pi,3); a=str2num('sin(0)'); b=str2double('1 2');");
    expect(numbers(result)).toEqual([1,3,2,4]);
    expect(pick(result, 'y')).toMatchObject({ data: [2], imag: [-3] });
    expect(pick(result, 'z')).toMatchObject({ text: '3.14' });
    expect(numbers(result, 'a')).toEqual([0]);
    expect(numbers(result, 'b')).toEqual([NaN]);
  });
  it('does not run commands or user-defined overrides when converting a numeric string', () => {
    const result = runOk("[x,ok]=str2num('input(\"prompt\")'); y=str2num('sin(0)'); function r=sin(a); r=99; end");
    expect(numbers(result)).toEqual([]);
    expect(pick(result, 'ok')).toMatchObject({ data: [false] });
    expect(numbers(result, 'y')).toEqual([0]);
    expect(result.output).toBe('');
  });
  it('reads queued input expressions and verbatim strings', () => {
    const result = runOk("a=2; x=input('Giá trị: '); s=input('Tên: ','s');", { inputs: ['[1 a^2]', '  Hà Nội  '] });
    expect(result.output).toBe('Giá trị: Tên: ');
    expect(numbers(result)).toEqual([1,4]);
    expect(pick(result, 's')).toMatchObject({ text: '  Hà Nội  ' });
  });
  it('reports unavailable input and invalid input expressions', () => {
    expect(run("input('Nhập số')").error?.tag).toBe('missing-input');
    expect(run("input('Nhập số')", { inputs: ['a=3'] }).error?.kind).toBe('runtime');
  });
  it('checks existence, type, and supports clc and clear', () => {
    const result = runOk("a=1; disp('hidden'); clc; b=exist('a','var'); clear a; x=exist('a'); c=class({}); d=exist('sin','builtin');");
    expect(result.output).toBe('');
    expect(numbers(result, 'b')).toEqual([1]);
    expect(numbers(result)).toEqual([0]);
    expect(numbers(result, 'd')).toEqual([5]);
    expect(pick(result, 'c')).toMatchObject({ text: 'cell' });
  });
  it('publishes at least 120 unique Vietnamese builtin entries', () => {
    expect(builtinDocs.length).toBeGreaterThanOrEqual(120);
    expect(new Set(builtinDocs.map(doc => doc.name)).size).toBe(builtinDocs.length);
    expect(builtinDocs.every(d => d.signature.startsWith(d.name + '(') && d.example && /[^\u0000-\u007f]/.test(d.description))).toBe(true);
    expect(builtinDocs.map(d => d.name)).toEqual(expect.arrayContaining(['meshgrid', 'polyfit', 'fprintf', 'syms']));
  });
});

describe('ép kiểu dữ liệu', () => {
  it.each([
    ['int8', -128, 127, -2],
    ['int16', -32768, 32767, -2],
    ['int32', -2147483648, 2147483647, -2],
    ['uint8', 0, 255, 0],
  ])('rounds, saturates and reports the class of %s', (type, min, max, roundedNegative) => {
    const result = runOk(`format bank; a=${type}([-Inf Inf; -1.5 1.5]); x=double(a); c=class(a); d=class(x); disp(${type}(1.5));`);
    expect(result.workspace.find(v => v.name === 'a')).toMatchObject({ className: type, size: '2x2' });
    expect(numbers(result)).toEqual([min, roundedNegative, max, 2]);
    expect(pick(result, 'c')).toMatchObject({ text: type });
    expect(pick(result, 'd')).toMatchObject({ text: 'double' });
    expect(result.output).toBe('     2\n');
  });
  it('preserves the integer class through indexing, reshaping and assignment', () => {
    const result = runOk("a=reshape([int8(1) int8(NaN)],2,1); b=a(2); a(2)=500; x=double(a); c=class(a); d=class(b);");
    expect(numbers(result)).toEqual([1, 127]);
    expect(pick(result, 'b')).toMatchObject({ data: [0] });
    expect(pick(result, 'c')).toMatchObject({ text: 'int8' });
    expect(pick(result, 'd')).toMatchObject({ text: 'int8' });
  });
  it('converts char codes, logical values and doubles with their MATLAB classes', () => {
    const result = runOk("a=char([65 66;67 68]); b=logical([0 -2; 9 0]); x=double(a); y=double(b); c=class(char(a)); d=class(b);");
    expect(pick(result, 'a')).toEqual({ type: 'char', rows: 2, cols: 2, text: 'AB\nCD' });
    expect(pick(result, 'b')).toEqual({ type: 'logical', rows: 2, cols: 2, data: [false, true, true, false] });
    expect(numbers(result)).toEqual([65, 67, 66, 68]);
    expect(numbers(result, 'y')).toEqual([0, 1, 1, 0]);
    expect(pick(result, 'c')).toMatchObject({ text: 'char' });
    expect(pick(result, 'd')).toMatchObject({ text: 'logical' });
  });
  it.each(['int8', 'int16', 'int32', 'uint8', 'double', 'logical', 'char'])('documents %s', name => {
    expect(builtinDocs.find(doc => doc.name === name)).toMatchObject({ signature: `${name}(A)` });
  });
});

describe('giải tích số và symbolic', () => {
  it.each<[string, number]>([
    ['integral(@(x) x.^2,0,1)', 1/3], ['integral(@(x) exp(-x),0,Inf)', 1],
    ['integral2(@(x,y) x+y,0,1,0,@(x) x)', 0.5], ['trapz([0 1 2],[0 1 4])', 3],
    ['fzero(@(x) cos(x)-x,[0 1])', 0.7390851332], ['fzero(@(x) x^2-9,2)', 3],
  ])('solves %s', (expression, expected) => {
    expect(numbers(runOk('x=' + expression + ';'))[0]).toBeCloseTo(expected, 8);
  });
  it('fits and evaluates a polynomial with centered coefficients and prediction errors', () => {
    const result = runOk('[p,s,mu]=polyfit(0:4,[1 4 9 16 25],2); [x,d]=polyval(p,[5 6],s,mu);');
    expect(numbers(result)[0]).toBeCloseTo(36, 10);
    expect(numbers(result)[1]).toBeCloseTo(49, 10);
    expect(numbers(result, 'd')[0]).toBeCloseTo(0, 10);
  });
  it('finds real and complex roots', () => {
    const result = runOk('x=sort(roots([1 -6 11 -6])); y=roots([1 0 4]);');
    for (const [i, n] of numbers(result).entries()) expect(n).toBeCloseTo(i + 1, 8);
    expect(pick(result, 'y')).toMatchObject({ data: [-0,-0], imag: [2,-2] });
  });
  it('computes numerical finite differences along the selected dimension', () => {
    const result = runOk('x=diff([1 4 9 16],2); y=diff([1 3;2 6],1,2);');
    expect(numbers(result)).toEqual([2,2]);
    expect(numbers(result, 'y')).toEqual([2,4]);
  });
  it('declares symbolic names, differentiates, substitutes and evaluates constants', () => {
    const result = runOk('syms t; d=diff(t^3+2*t,t); x=double(subs(d,t,2));');
    expect(pick(result, 't')).toMatchObject({ type: 'sym', text: 't' });
    expect(numbers(result)).toEqual([14]);
  });
  it('computes symbolic integrals and integrates sine', () => {
    const result = runOk('syms t; x=double(int(t^2,t,0,3)); y=double(int(sin(t),t,0,pi));');
    expect(numbers(result)).toEqual([9]);
    expect(numbers(result, 'y')[0]).toBeCloseTo(2, 9);
  });
  it('expands, simplifies, solves an equation and displays pretty output', () => {
    const result = runOk('syms t; f=expand((t+1)^2); g=simplify(f-(t^2+2*t)); x=double(g); r=solve(t^2==4,t); pretty(f);');
    expect(numbers(result)).toEqual([1]);
    expect(numbers(result, 'r')).toEqual([-2,2]);
    expect(result.output).toContain('t^2');
  });
  it('returns complex square roots and exposes real and imaginary parts', () => {
    const result = runOk('z=sqrt(-9); x=imag(z); r=real(conj(4+3i));');
    expect(numbers(result)).toEqual([3]);
    expect(numbers(result, 'r')).toEqual([4]);
  });
  it('preserves real infinity and avoids overflow when dividing large complex numbers', () => {
    const result = runOk('x=2*Inf; y=(1e200+1e200i)/(1e200+1e200i);');
    expect(pick(result)).toEqual({ type: 'double', rows: 1, cols: 1, data: [Infinity] });
    expect(numbers(result, 'y')).toEqual([1]);
  });
});

describe('figure model', () => {
  it('records line syntax, properties, labels, hold, grid, legend and limits', () => {
    const result = runOk("figure(2); plot(1:3,[1 4 9],'r--o','LineWidth',2,'DisplayName','g'); hold on; plot(1:3,3:-1:1,'k:'); grid on; xlabel('x'); ylabel('y'); title('Hình'); legend show; axis equal; xlim([0 4]); ylim([0 10]);");
    expect(result.figures).toMatchObject([{ id: 2, axes: [{ title: 'Hình', xlabel: 'x', ylabel: 'y', grid: true, hold: true,
      legend: ['g','data2'], axisEqual: true, xlim: [0,4], ylim: [0,10], series: [
        { kind: 'line', lineStyle: '--', marker: 'o', color: '#ff0000', lineWidth: 2, x: [1,2,3], y: [1,4,9] },
        { kind: 'line', lineStyle: ':', color: '#000000', y: [3,2,1] },
      ] }] }]);
  });
  it('supports subplots, plot3, bar, close, clf and automatic limits', () => {
    const result = runOk("figure(1); plot([1 2]); clf; figure(3); subplot(211); plot3(1:3,2:4,3:5); zlabel('z'); zlim([2 6]); subplot(2,1,2); bar([10 20],[4 5]); x=xlim(); close(1);");
    expect(numbers(result)).toEqual([10,20]);
    expect(result.figures).toMatchObject([{ id: 3, axes: [{ subplot: { index: 1 }, is3d: true, zlabel: 'z', zlim: [2,6], series: [{ z: [3,4,5] }] },
      { subplot: { index: 2 }, series: [{ kind: 'bar', x: [10,20], y: [4,5] }] }] }]);
  });
  it('draws matrix columns and replaces a prior plot with hold off', () => {
    const result = runOk("plot(1:2,[5 6],'r'); plot([1 2;3 4]);");
    expect(result.figures[0]?.axes[0]?.series).toMatchObject([{ y: [1,3] }, { y: [2,4] }]);
  });
  it('restores the selected subplot when switching between figures', () => {
    const result = runOk("figure(1); subplot(2,1,1); plot(1:3); subplot(2,1,2); plot(1:2); subplot(2,1,1); figure(2); figure(1); title('first');");
    expect(result.figures[0]?.axes[0]?.title).toBe('first');
    expect(result.figures[0]?.axes[1]?.title).toBeUndefined();
  });
  it('stores both grid matrices and surface values with row-major coordinates in the figure', () => {
    const result = runOk('[X,Y]=meshgrid(1:3,2:3); Z=X+Y; surf(X,Y,Z); hold on; mesh(1:3,2:3,Z);');
    expect(pick(result, 'X')).toMatchObject({ rows: 2, cols: 3, data: [1,1,2,2,3,3] });
    expect(pick(result, 'Y')).toMatchObject({ rows: 2, cols: 3, data: [2,3,2,3,2,3] });
    expect(result.figures[0]?.axes[0]?.series).toMatchObject([
      { style: 'surf', x: [[1,2,3],[1,2,3]], y: [[2,2,2],[3,3,3]], z: [[3,4,5],[4,5,6]] },
      { style: 'mesh', z: [[3,4,5],[4,5,6]] },
    ]);
  });
  it('interpolates real contour geometry at a requested level', () => {
    const result = runOk('contour([0 2;0 2],[1 1]);');
    const [surface, line] = result.figures[0]!.axes[0]!.series;
    expect(surface).toMatchObject({ style: 'contour' });
    expect(line).toMatchObject({ kind: 'line', x: [1.5, 1.5, NaN], y: [1, 2, NaN] });
  });
  it('creates both million-point meshgrid matrices in less than two seconds', () => {
    const start = Date.now();
    const result = runOk('[X,Y]=meshgrid(1:1000,1:1000);');
    expect(Date.now() - start).toBeLessThan(2000);
    expect(result.workspace.map(v => v.size)).toEqual(['1000x1000', '1000x1000']);
    expect(numbers(result, 'X')[999001]).toBe(1000);
    expect(numbers(result, 'Y')[999001]).toBe(2);
  });
  it('also completes a million-point meshgrid without an output assignment', () => {
    const result = runOk('meshgrid(1:1000,1:1000)');
    expect(result.durationMs).toBeLessThan(2000);
    expect(result.workspace[0]).toMatchObject({ name: 'ans', size: '1000x1000' });
    expect(result.output).toMatch(/^ans =\n/);
  });
});
