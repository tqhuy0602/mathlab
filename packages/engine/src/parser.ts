import { keywords, type Expr, type FunctionNode, type Program, type Stmt } from './ast';
import { syntax, type Budget } from './errors';
import { lex, type Token } from './lexer';
import type { AstNode } from './types';

const precedence: Record<string, number> = {
  '||': 1, '&&': 2, '|': 3, '&': 4,
  '==': 5, '~=': 5, '<': 5, '>': 5, '<=': 5, '>=': 5,
  ':': 6, '+': 7, '-': 7, '*': 8, '/': 8, '\\': 8, '.*': 8, './': 8, '.\\': 8,
  '^': 10, '.^': 10,
};
const commands = new Set([
  'syms', 'format', 'hold', 'grid', 'axis', 'close', 'clear', 'clc', 'xlabel', 'ylabel',
  'zlabel', 'title', 'legend', 'disp', 'figure', 'clf', 'who', 'whos', 'xlim', 'ylim', 'zlim', 'rng',
]);
const separators = [';', ',', '\n'];
const blockWords = ['else', 'elseif', 'case', 'otherwise', 'end'];

function matches(token: Token, text: string): boolean {
  return token.kind !== 'string' && token.text === text;
}

class Parser {
  private index = 0;
  private indexing = 0;
  private nesting = 0;
  private loops = 0;

  constructor(private readonly tokens: Token[], private readonly budget?: Budget) {}

  private get current(): Token { return this.tokens[this.index]!; }
  private atEnd(): boolean { return this.current.kind === 'eof'; }
  private at(text: string): boolean { return matches(this.current, text); }
  private atAny(texts: readonly string[]): boolean { return texts.some(text => this.at(text)); }

  private take(): Token {
    const token = this.current;
    if (token.kind !== 'eof') this.index++;
    this.budget?.tick(token.pos);
    return token;
  }

  private accept(text: string): boolean {
    if (!this.at(text)) return false;
    this.take();
    return true;
  }

  private expect(text: string): void {
    if (!this.accept(text)) syntax(`thiếu \`${text}\`. Kiểm tra lại cú pháp.`, this.current.pos);
  }

  private ident(): Token {
    const token = this.current;
    if (token.kind !== 'ident' || keywords.has(token.text)) syntax('cần tên biến hoặc tên hàm hợp lệ.', token.pos);
    return this.take();
  }

  private guarded<T>(parse: () => T): T {
    const pos = this.current.pos;
    if (++this.nesting > 200) {
      if (this.budget) this.budget.stop(pos);
      syntax('biểu thức hoặc khối lồng quá sâu.', pos);
    }
    try {
      return parse();
    } finally {
      this.nesting--;
    }
  }

  program(): Program {
    const pos = this.current.pos;
    const body = this.block();
    return { type: 'Program', pos, body, children: body };
  }

  private skipSeparators(): void {
    while (this.atAny(separators)) this.take();
  }

  private block(stops: string[] = []): Stmt[] {
    const body: Stmt[] = [];
    this.skipSeparators();
    while (!this.atEnd() && !this.atAny(stops)) {
      if (this.atAny(blockWords)) syntax(`không có khối phù hợp với \`${this.current.text}\`.`, this.current.pos);
      const statement = this.guarded(() => this.statement(stops));
      body.push(statement);
      if (this.atEnd() || this.atAny(stops)) break;
      if (statement.type === 'Function' && this.at('function')) continue;
      if (!this.atAny(separators)) syntax('cần dấu phân cách hoặc xuống dòng sau câu lệnh.', this.current.pos);
      this.skipSeparators();
    }
    return body;
  }

  private headerEnd(): void {
    if (this.current.kind !== 'eof' && !this.atAny(separators) && !this.atAny(blockWords)) {
      syntax('cần dấu phân cách hoặc xuống dòng trước thân khối.', this.current.pos);
    }
    this.skipSeparators();
  }

  private blockEnd(opener: Token, label: string): void {
    if (!this.accept('end')) {
      syntax(`thiếu \`end\` cho ${label} \`${opener.text}\` mở ở dòng ${opener.pos.line}.`, this.current.pos);
    }
  }

  private loopBody(): Stmt[] {
    this.loops++;
    try {
      return this.block(['end']);
    } finally {
      this.loops--;
    }
  }

  private statement(stops: string[]): Stmt {
    const token = this.current;
    const { pos } = token;
    switch (token.kind === 'ident' ? token.text : '') {
      case 'if': {
        this.take();
        const branches = [];
        do {
          const cond = this.expr();
          this.headerEnd();
          branches.push({ cond, body: this.block(['elseif', 'else', 'end']) });
        } while (this.accept('elseif'));
        const fallback = this.accept('else') ? this.block(['end']) : [];
        this.blockEnd(token, 'khối');
        return { type: 'If', pos, branches, fallback, children: [...branches.flatMap(b => [b.cond, ...b.body]), ...fallback] };
      }
      case 'for': {
        this.take();
        const parens = this.accept('(');
        const { text: name } = this.ident();
        this.expect('=');
        const range = this.expr();
        if (parens) this.expect(')');
        this.headerEnd();
        const body = this.loopBody();
        this.blockEnd(token, 'vòng');
        return { type: 'For', pos, name, range, body, children: [range, ...body] };
      }
      case 'while': {
        this.take();
        const cond = this.expr();
        this.headerEnd();
        const body = this.loopBody();
        this.blockEnd(token, 'vòng');
        return { type: 'While', pos, cond, body, children: [cond, ...body] };
      }
      case 'switch': {
        this.take();
        const value = this.expr();
        this.headerEnd();
        const cases = [];
        while (this.accept('case')) {
          const match = this.expr();
          this.headerEnd();
          cases.push({ match, body: this.block(['case', 'otherwise', 'end']) });
        }
        const fallback = this.accept('otherwise') ? this.block(['end']) : [];
        this.blockEnd(token, 'khối');
        return { type: 'Switch', pos, value, cases, fallback, children: [value, ...cases.flatMap(c => [c.match, ...c.body]), ...fallback] };
      }
      case 'function':
        if (stops.length) syntax('đặt khai báo hàm ở cấp script, bên ngoài khối lệnh.', pos);
        return this.functionNode();
      case 'break':
      case 'continue':
        if (!this.loops) syntax(`chỉ dùng \`${token.text}\` trong vòng lặp.`, pos);
        this.take();
        return { type: token.text === 'break' ? 'Break' : 'Continue', pos, children: [] };
      case 'return':
        this.take();
        return { type: 'Return', pos, children: [] };
    }
    const next = this.tokens[this.index + 1];
    if (token.kind === 'ident' && commands.has(token.text) && next && next.gap &&
      !['(', '=', '.', '{'].some(text => matches(next, text)) &&
      (next.kind === 'ident' || next.kind === 'string' || next.kind === 'number' || matches(next, '-'))) {
      const args: string[] = [];
      this.take();
      while (this.current.kind !== 'eof' && !this.atAny(separators)) {
        const arg = this.take();
        if (!arg.gap && arg.kind === 'symbol' && args.length) args[args.length - 1] += arg.text;
        else if (!arg.gap && args.at(-1)?.endsWith('-')) args[args.length - 1] += arg.text;
        else args.push(arg.text);
      }
      return { type: 'Command', pos, name: token.text, args, children: [] };
    }
    const left = this.expr();
    const silent = () => this.at(';');
    if (this.accept('=')) {
      if (!this.assignable(left, true)) syntax('vế trái phép gán cần là biến hoặc chỉ số hợp lệ.', left.pos);
      const value = this.expr();
      return { type: 'Assign', pos, target: left, value, silent: silent(), children: [left, value] };
    }
    return { type: 'Expression', pos, value: left, silent: silent(), children: [left] };
  }

  private assignable(node: Expr, list = false): boolean {
    switch (node.type) {
      case 'Ident': return true;
      case 'Call': case 'CellIndex': case 'Field': return this.assignable(node.target);
      case 'Matrix': return list && node.rows.length === 1 && node.rows[0]!.length > 0 &&
        node.rows[0]!.every(entry => entry.type === 'Ignore' || this.assignable(entry));
      default: return false;
    }
  }

  private functionNode(): FunctionNode {
    const { pos } = this.take();
    const outputs: string[] = [];
    let name: string;
    if (this.accept('[')) {
      while (!this.at(']')) {
        outputs.push(this.ident().text);
        if (!this.accept(',') && !this.current.gap) break;
      }
      this.expect(']');
      this.expect('=');
      name = this.ident().text;
    } else {
      name = this.ident().text;
      if (this.accept('=')) {
        outputs.push(name);
        name = this.ident().text;
      }
    }
    const params = this.accept('(') ? this.parameterList() : [];
    this.headerEnd();
    const body = this.block(['end', 'function']);
    this.accept('end'); // Trong file hàm, EOF hoặc khai báo hàm kế tiếp cũng đóng thân.
    return { type: 'Function', name, pos, params, outputs, body, children: body };
  }

  private parameterList(): string[] {
    const params: string[] = [];
    if (!this.at(')')) {
      do params.push(this.accept('~') ? '~' : this.ident().text); while (this.accept(','));
    }
    this.expect(')');
    return params;
  }

  private expr(min = 0, concat = false): Expr {
    return this.guarded(() => {
      let left = this.prefix(concat);
      for (;;) {
        const token = this.current;
        if (token.kind !== 'symbol') break;
        const op = token.text;
        const next = this.tokens[this.index + 1];
        if (concat && token.gap && (['(', '{'].includes(op) ||
          (['+', '-'].includes(op) && next && !next.gap && next.kind !== 'newline'))) break;
        if (['(', '{', '.', "'", ".'"].includes(op)) {
          left = this.postfix(left);
          continue;
        }
        const priority = precedence[op];
        if (priority === undefined || priority < min) break;
        this.take();
        const right = this.expr(priority + 1, concat);
        if (op === ':') {
          const prior = left.type === 'Range' ? left : undefined;
          if (prior?.step) syntax('range có tối đa ba thành phần.', token.pos);
          const first = prior?.first ?? left;
          const step = prior?.last;
          left = { type: 'Range', pos: first.pos, first, step, last: right, children: step ? [first, step, right] : [first, right] };
        } else {
          left = { type: 'Binary', pos: token.pos, op, left, right, children: [left, right] };
        }
      }
      return left;
    });
  }

  private prefix(concat: boolean): Expr {
    const token = this.take();
    const { text, pos } = token;
    if (token.kind === 'number') {
      const imaginary = /[ij]$/.test(text);
      return { type: 'Number', pos, value: Number(text.replace(/[ij]$/, '').replace(/[dD]/, 'e')), imaginary, children: [] };
    }
    if (token.kind === 'string') return { type: 'String', pos, value: text, children: [] };
    if (token.kind === 'ident') {
      if (text === 'end' && this.indexing) return { type: 'End', pos, children: [] };
      if (!keywords.has(text)) return { type: 'Ident', pos, name: text, children: [] };
    }
    if (token.kind === 'symbol') {
      if (text === ':' && this.indexing) return { type: 'All', pos, children: [] };
      if (['+', '-', '~'].includes(text)) {
        if (text === '~' && concat && (this.atAny([',', ']', ';', '\n']) || this.current.gap)) {
          return { type: 'Ignore', pos, children: [] };
        }
        const operand = this.expr(9, concat);
        return { type: 'Unary', pos, op: text, operand, children: [operand] };
      }
      if (text === '(') {
        const value = this.expr();
        this.expect(')');
        return value;
      }
      if (text === '[' || text === '{') return this.literal(token);
      if (text === '@') {
        if (!this.accept('(')) return { type: 'Handle', pos, name: this.ident().text, children: [] };
        const params = this.parameterList();
        const body = this.expr(0, concat);
        return { type: 'Anonymous', pos, params, body, children: [body] };
      }
    }
    syntax('cần biểu thức MATLAB hợp lệ.', pos);
  }

  private literal(token: Token): Expr {
    const close = token.text === '[' ? ']' : '}';
    const rows: Expr[][] = [];
    let row: Expr[] = [];
    while (!this.at(close)) {
      if (this.atAny([';', '\n'])) {
        if (row.length) rows.push(row);
        row = [];
        this.take();
        continue;
      }
      const entry = this.expr(0, true);
      row.push(entry);
      if (!this.accept(',') && !this.atAny([close, ';', '\n']) && !this.current.gap) this.expect(close);
    }
    this.take();
    if (row.length) rows.push(row);
    return { type: token.text === '[' ? 'Matrix' : 'Cell', pos: token.pos, rows, children: rows.flat() };
  }

  private postfix(target: Expr): Expr {
    const { text, pos } = this.take();
    if (text === "'" || text === ".'") return { type: 'Transpose', pos, op: text, operand: target, children: [target] };
    if (text === '.') {
      if (!this.accept('(')) return { type: 'Field', pos, target, field: this.ident().text, children: [target] };
      const field = this.expr();
      this.expect(')');
      return { type: 'Field', pos, target, field, children: [target, field] };
    }
    const close = text === '(' ? ')' : '}';
    const args: Expr[] = [];
    this.indexing++;
    try {
      while (this.at('\n')) this.take();
      if (!this.at(close)) {
        do {
          while (this.at('\n')) this.take();
          args.push(this.expr());
          while (this.at('\n')) this.take();
        } while (this.accept(','));
      }
      this.expect(close);
    } finally {
      this.indexing--;
    }
    const children: AstNode[] = [target, ...args];
    return { type: text === '(' ? 'Call' : 'CellIndex', pos, name: target.name, target, args, children };
  }
}

export function parseProgram(code: string, budget?: Budget): Program {
  return new Parser(lex(code, budget && (pos => budget.tick(pos))), budget).program();
}
