import { keywords } from './ast';
import { syntax } from './errors';
import type { SourcePos } from './types';

export interface Token {
  kind: 'number' | 'string' | 'ident' | 'symbol' | 'newline' | 'eof';
  text: string;
  pos: SourcePos;
  gap: boolean;
}

const numbers = /(?:\d+\.(?![*/\\^'.])\d*|\.\d+|\d+)(?:[eEdD][+-]?\d+)?(?:[ij](?![\w]))?/y;
const identifiers = /[A-Za-z_]\w*/y;
const pairs = new Set(['.*', './', '.\\', '.^', ".'", '==', '~=', '<=', '>=', '&&', '||']);

export function lex(code: string, tick?: (pos: SourcePos) => void): Token[] {
  const tokens: Token[] = [];
  let offset = 0;
  let line = 1;
  let col = 1;
  let gap = false;
  const position = () => ({ line, col });
  const emit = (kind: Token['kind'], text: string, pos = position()) => {
    tokens.push({ kind, text, pos, gap });
    gap = false;
  };
  const advance = (count = 1) => {
    offset += count;
    col += count;
  };
  const newline = () => {
    offset += code[offset] === '\r' && code[offset + 1] === '\n' ? 2 : 1;
    line++;
    col = 1;
  };
  while (offset < code.length) {
    const ch = code[offset]!;
    if (!(offset % 256) || col === 1) tick?.(position());
    if (ch === ' ' || ch === '\t' || ch === '\f') {
      gap = true;
      advance();
    } else if (ch === '\r' || ch === '\n') {
      emit('newline', '\n');
      newline();
    } else if (code.startsWith('...', offset) || ch === '%') {
      if (code.startsWith('%{', offset)) {
        const start = position();
        advance(2);
        while (offset < code.length && !code.startsWith('%}', offset)) {
          if (offset % 1024 === 0) tick?.(position());
          if (code[offset] === '\r' || code[offset] === '\n') {
            emit('newline', '\n');
            newline();
            tick?.(position());
          } else {
            advance();
          }
        }
        if (offset === code.length) syntax('thiếu `%}` để đóng chú thích khối.', start);
        advance(2);
      } else {
        const continuation = ch !== '%';
        while (offset < code.length && code[offset] !== '\r' && code[offset] !== '\n') {
          if (offset % 1024 === 0) tick?.(position());
          advance();
        }
        if (continuation && offset < code.length) newline();
      }
      gap = true;
    } else {
      const previous = tokens.at(-1);
      const transpose = ch === "'" && !gap && previous && (
        previous.kind === 'number' || previous.kind === 'string' ||
        (previous.kind === 'ident' && (!keywords.has(previous.text) || previous.text === 'end')) ||
        [')', ']', '}', "'", ".'"].includes(previous.text)
      );
      if (ch === '"' || (ch === "'" && !transpose)) {
        const start = position();
        let value = '';
        let closed = false;
        advance();
        while (offset < code.length && code[offset] !== '\n' && code[offset] !== '\r') {
          if (offset % 1024 === 0) tick?.(position());
          const current = code[offset]!;
          advance();
          if (current === ch) {
            if (code[offset] !== ch) {
              closed = true;
              break;
            }
            advance();
          }
          value += current;
        }
        if (!closed) syntax('thiếu dấu đóng chuỗi.', start);
        emit('string', value, start);
        continue;
      }
      numbers.lastIndex = offset;
      identifiers.lastIndex = offset;
      const number = numbers.exec(code)?.[0];
      const ident = number ? undefined : identifiers.exec(code)?.[0];
      const pair = code.slice(offset, offset + 2);
      if (number || ident) {
        emit(number ? 'number' : 'ident', (number ?? ident)!);
        advance((number ?? ident)!.length);
      } else if (pairs.has(pair)) {
        emit('symbol', pair);
        advance(2);
      } else if ("+-*/\\^~=<>&|:;,.()[]{}@'".includes(ch)) {
        emit('symbol', ch);
        advance();
      } else {
        syntax(`không nhận ra ký tự \`${ch}\`. Kiểm tra lại cú pháp MATLAB.`, position());
      }
    }
  }
  emit('eof', '');
  return tokens;
}
