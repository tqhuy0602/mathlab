import { StreamLanguage, type StreamParser } from '@codemirror/language';
import { builtinDocs } from '@mlab/engine';

const MATLAB_KEYWORDS = new Set([
  'break',
  'case',
  'catch',
  'classdef',
  'continue',
  'else',
  'elseif',
  'end',
  'for',
  'function',
  'global',
  'if',
  'otherwise',
  'parfor',
  'persistent',
  'return',
  'spmd',
  'switch',
  'syms',
  'try',
  'while',
]);

const FALLBACK_BUILTINS = [
  'abs', 'acos', 'all', 'any', 'asin', 'atan', 'atan2', 'axis', 'bar', 'ceil',
  'class', 'clf', 'close', 'contour', 'cos', 'cross', 'cumprod', 'cumsum',
  'det', 'diag', 'diff', 'disp', 'dot', 'double', 'exist', 'exp', 'expand',
  'eye', 'factorial', 'figure', 'find', 'fix', 'fliplr', 'flipud', 'floor',
  'fprintf', 'fzero', 'gcd', 'grid', 'hold', 'inf', 'Inf', 'input', 'int',
  'integral', 'integral2', 'inv', 'ischar', 'isempty', 'isequal', 'islogical',
  'isnumeric', 'isprime', 'kron', 'lcm', 'legend', 'length', 'linspace', 'log',
  'log10', 'lower', 'max', 'mean', 'median', 'mesh', 'meshgrid', 'min', 'mod',
  'nan', 'NaN', 'nargin', 'nargout', 'nchoosek', 'norm', 'num2str', 'numel',
  'ones', 'pi', 'plot', 'plot3', 'polyfit', 'polyval', 'pretty', 'primes',
  'prod', 'rand', 'randi', 'randn', 'rank', 'rem', 'repmat', 'reshape', 'roots',
  'round', 'sign', 'simplify', 'sin', 'size', 'solve', 'sort', 'sprintf', 'sqrt',
  'str2double', 'str2num', 'strcat', 'strrep', 'strsplit', 'subplot', 'subs',
  'sum', 'surf', 'sym', 'tan', 'title', 'trace', 'transpose', 'trapz', 'true',
  'false', 'unique', 'upper', 'xlabel', 'xlim', 'ylabel', 'ylim', 'zeros',
  'zlabel', 'zlim',
];

const BUILTIN_SET = new Set<string>([
  ...FALLBACK_BUILTINS,
  ...builtinDocs.map((d) => d.name),
]);

interface MatlabState {
  blockCommentDepth: number;
  lastTokenWasValue: boolean;
}

const matlabParser: StreamParser<MatlabState> = {
  startState: () => ({
    blockCommentDepth: 0,
    lastTokenWasValue: false,
  }),

  token(stream, state) {
    if (state.blockCommentDepth > 0) {
      if (stream.match(/^\s*%\{/)) {
        state.blockCommentDepth++;
        stream.skipToEnd();
        return 'comment';
      }
      if (stream.match(/^\s*%\}/)) {
        state.blockCommentDepth--;
        stream.skipToEnd();
        return 'comment';
      }
      stream.skipToEnd();
      return 'comment';
    }

    if (stream.eatSpace()) {
      return null;
    }

    // Block comment start %{
    if (stream.sol() && stream.match(/^%\{\s*$/)) {
      state.blockCommentDepth = 1;
      state.lastTokenWasValue = false;
      return 'comment';
    }

    // Line comment %
    if (stream.peek() === '%') {
      stream.skipToEnd();
      state.lastTokenWasValue = false;
      return 'comment';
    }

    // Line continuation ...
    if (stream.match('...')) {
      stream.skipToEnd();
      state.lastTokenWasValue = false;
      return 'meta';
    }

    // Double-quoted string
    if (stream.peek() === '"') {
      stream.next();
      while (!stream.eol()) {
        const ch = stream.next();
        if (ch === '"') {
          if (stream.peek() === '"') {
            stream.next();
          } else {
            break;
          }
        }
      }
      state.lastTokenWasValue = true;
      return 'string';
    }

    // Single-quoted string vs transpose operator '
    if (stream.peek() === "'") {
      if (state.lastTokenWasValue) {
        stream.next();
        return 'operator';
      }
      stream.next();
      while (!stream.eol()) {
        const ch = stream.next();
        if (ch === "'") {
          if (stream.peek() === "'") {
            stream.next();
          } else {
            break;
          }
        }
      }
      state.lastTokenWasValue = true;
      return 'string';
    }

    // Numbers (int, float, scientific, imaginary suffix i/j)
    if (stream.match(/^(?:\d+\.\d*|\.\d+|\d+)(?:[eE][+-]?\d+)?[ij]?/)) {
      state.lastTokenWasValue = true;
      return 'number';
    }

    // Identifiers, keywords, builtins
    if (stream.match(/^[A-Za-z_][A-Za-z0-9_]*/)) {
      const word = stream.current();
      if (MATLAB_KEYWORDS.has(word)) {
        state.lastTokenWasValue = word === 'end';
        return 'keyword';
      }
      if (BUILTIN_SET.has(word)) {
        state.lastTokenWasValue = true;
        return 'builtin';
      }
      state.lastTokenWasValue = true;
      return 'variableName';
    }

    // Multi-char operators
    if (stream.match(/^(?:\.\*|\.\/|\.\\|\.\^|\.'|==|~=|<=|>=|&&|\|\|)/)) {
      state.lastTokenWasValue = false;
      return 'operator';
    }

    const ch = stream.next();
    if (ch === ')' || ch === ']' || ch === '}') {
      state.lastTokenWasValue = true;
      return 'bracket';
    }
    if (ch === '(' || ch === '[' || ch === '{') {
      state.lastTokenWasValue = false;
      return 'bracket';
    }
    if (ch && /[+\-*/\\^=<>~&|:@]/.test(ch)) {
      state.lastTokenWasValue = false;
      return 'operator';
    }

    state.lastTokenWasValue = false;
    return ch === ',' || ch === ';' ? 'separator' : null;
  },

  languageData: {
    commentTokens: { line: '%' },
  },
};

export const matlabLanguage = StreamLanguage.define(matlabParser);

/** Basic MATLAB auto-formatter: normalizes indentation by block open/close keywords. */
export function formatMatlabCode(code: string): string {
  const openRe = /^\s*(?:for|parfor|while|if|switch|function|try)\b/;
  const midRe = /^\s*(?:elseif|else|case|otherwise|catch)\b/;
  const closeRe = /^\s*end\b/;

  const lines = code.replace(/\r\n/g, '\n').split('\n');
  let indent = 0;
  const out: string[] = [];

  for (const raw of lines) {
    const trimmed = raw.trim();
    if (trimmed.length === 0) {
      out.push('');
      continue;
    }

    if (closeRe.test(trimmed)) {
      indent = Math.max(0, indent - 1);
      out.push(`${'    '.repeat(indent)}${trimmed}`);
      continue;
    }

    if (midRe.test(trimmed)) {
      const level = Math.max(0, indent - 1);
      out.push(`${'    '.repeat(level)}${trimmed}`);
      continue;
    }

    out.push(`${'    '.repeat(indent)}${trimmed}`);

    if (openRe.test(trimmed) && !/\bend\s*;?\s*(%.*)?$/.test(trimmed)) {
      indent++;
    }
  }

  return out.join('\n');
}
