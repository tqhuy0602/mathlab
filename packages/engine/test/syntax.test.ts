import { describe, expect, it } from 'vitest';
import { getAstFeatures, parse, run } from '../src';
import { lex } from '../src/lexer';
import { parseProgram } from '../src/parser';

describe('lexer', () => {
  it('tracks 1-based locations through CRLF and tabs', () => {
    expect(lex('x=1\r\n\ty=2').filter(t => t.kind === 'ident').map(t => t.pos)).toEqual([
      { line: 1, col: 1 }, { line: 2, col: 2 },
    ]);
  });
  it('removes line and block comments with accurate lines', () => {
    const tokens = lex('% a\n%{\nfake()\n%}\nx = 1 % y\n');
    expect(tokens.filter(t => t.kind === 'ident')).toMatchObject([{ text: 'x', pos: { line: 5, col: 1 } }]);
  });
  it('joins continuation lines and discards trailing text', () => {
    const tokens = lex('1 + ... trailing text\n 2');
    expect(tokens.map(t => t.text)).toEqual(['1', '+', '2', '']);
    expect(tokens[2]).toMatchObject({ gap: true, pos: { line: 2, col: 2 } });
  });
  it('distinguishes postfix quote and quoted text', () => {
    const tokens = lex("A' + A.'; 'it''s'; \"a\"\"b\"");
    expect(tokens.filter(t => t.kind === 'symbol').map(t => t.text)).toEqual(["'", '+', ".'", ';', ';']);
    expect(tokens.filter(t => t.kind === 'string').map(t => t.text)).toEqual(["it's", 'a"b']);
  });
  it('recognizes exponents, decimal points and imaginary literals', () => {
    expect(lex('1e-3 2D+3 .5 2. 3i 4j 1.*x').map(t => t.text)).toEqual(['1e-3', '2D+3', '.5', '2.', '3i', '4j', '1', '.*', 'x', '']);
  });
  it('recognizes all compound operators', () => {
    const operators = ['.*', './', '.\\', '.^', ".'", '==', '~=', '<=', '>=', '&&', '||'];
    expect(lex(operators.join(' ')).filter(t => t.kind === 'symbol').map(t => t.text)).toEqual(operators);
  });
  it.each(['%{thiếu', "'thiếu", '"thiếu', 'a # 2'])('diagnoses bad tokens in %s', source => {
    expect(parse(source)).toMatchObject({ ast: null, errors: [{ kind: 'syntax', pos: { line: 1 } }] });
  });
});

describe('parser', () => {
  it('returns a program, located statements and calls', () => {
    const parsed = parse('a=0;\nfor k = 1:4\n a = a + sqrt(k);\nend');
    expect(parsed.errors).toEqual([]);
    expect(parsed.ast).toMatchObject({ type: 'Program', children: [{ type: 'Assign' }, { type: 'For', pos: { line: 2, col: 1 } }] });
    expect(getAstFeatures(parsed.ast!).calls).toContain('sqrt');
  });
  it('keeps both step and bounds in the range AST', () => {
    const ast = parseProgram('9:-2:1');
    expect(ast.body[0]).toMatchObject({ type: 'Expression', value: { type: 'Range', first: { value: 9 }, step: { op: '-' }, last: { value: 1 } } });
  });
  it('distinguishes signed literal entries from subtraction', () => {
    const ast = parseProgram('A = [1 -2; 3 - 4, 5];');
    expect(ast.body[0]).toMatchObject({ silent: true, value: { rows: [[{ value: 1 }, { type: 'Unary' }], [{ type: 'Binary' }, { value: 5 }]] } });
  });
  it('supports commands, parentheses, comma separators and field expressions', () => {
    const ast = parseProgram("grid on, S.('x') = (2+3); disp 'ok'");
    expect(ast.body).toMatchObject([{ type: 'Command', args: ['on'] },
      { type: 'Assign', target: { type: 'Field', field: { value: 'x' } } }, { type: 'Command', args: ['ok'] }]);
  });
  it('parses function outputs, placeholders, parameter lists and implicit closure', () => {
    const ast = parseProgram('function [a b] = f(x,~)\na=x;\nb=2;\nfunction z=g(x)\nz=x+1;');
    expect(ast.body).toMatchObject([{ type: 'Function', name: 'f', params: ['x', '~'], outputs: ['a', 'b'] },
      { type: 'Function', name: 'g', params: ['x'], outputs: ['z'] }]);
  });
  it('allows newlines inside calls, an indexing colon and end', () => {
    const ast = parseProgram('A(\n :,\n end-1\n)');
    expect(ast.body[0]).toMatchObject({ value: { type: 'Call', args: [{ type: 'All' }, { left: { type: 'End' } }] } });
  });
  it('uses AST scope for indexing, function handles, commands and declarations', () => {
    const ast = parse('sum=[4 5]; a=sum(1); b=@max; b(1,2); disp ok; % for f()\nfunction y=f(max)\ny=max(1);\nend').ast!;
    const features = getAstFeatures(ast);
    expect([...features.calls].sort()).toEqual(['b', 'disp', 'max']);
    expect([...features.nodes]).toEqual(expect.arrayContaining(['index', 'function']));
    expect(features.nodes.has('for')).toBe(false);
  });
  it('gives the requested missing-end message', () => {
    expect(parse('for k = 1:3\n    x = k;\n').errors[0]).toEqual({
      kind: 'syntax', pos: { line: 3, col: 1 }, message: 'Dòng 3: thiếu `end` cho vòng `for` mở ở dòng 1.',
    });
  });
  it.each(['break', 'continue', 'end', 'a=:', '1=x', 'A(2 = 3', '1:2:3:4', '1 2', 'if x y=2;end', 'x=[1 2', 'if 1; function f; end; end'])(
    'rejects invalid code before evaluation: %s', source => {
      expect(run(source).error?.kind).toBe('syntax');
    },
  );
});
