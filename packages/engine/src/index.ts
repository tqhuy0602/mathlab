export * from './types';
import type { AstNode, EngineError, RunOptions, RunResult, Session } from './types';
import { Budget, errorDetail } from './errors';
import { Interpreter } from './evaluator';
import { parseProgram } from './parser';
import { builtinDocs as docs } from './docs';

export { getAstFeatures } from './analysis';
export { createRandom } from './random';
export { evaluateSymbol, parseSymbol, variables as symbolicVariables } from './symbolic';
export { equal as equalValues } from './values';
export { preview as previewValue } from './format';
export { normalizePlotColor } from './plot';

/** Chạy một đoạn code trong workspace mới. */
export function run(code: string, opts?: RunOptions): RunResult {
  return createSession().run(code, opts);
}

export function createSession(): Session {
  return new Interpreter();
}

/** Parse không chạy. Lỗi cú pháp trả về trong `errors` (có pos) để editor gạch đỏ. */
export function parse(code: string): { ast: AstNode | null; errors: EngineError[] } {
  try {
    return { ast: parseProgram(code, new Budget()), errors: [] };
  } catch (error) {
    return { ast: null, errors: [errorDetail(error)] };
  }
}

/** ~200 builtin cho autocomplete/hover: tên, chữ ký, mô tả tiếng Việt 1 dòng, ví dụ. */
export interface BuiltinDoc {
  name: string;
  signature: string;
  description: string;
  example: string;
  group: 'math' | 'matrix' | 'control' | 'io' | 'plot2d' | 'plot3d' | 'numeric' | 'symbolic' | 'string';
}
export const builtinDocs: BuiltinDoc[] = docs;
