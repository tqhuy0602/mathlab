export * from './types';
import type { AstNode, EngineError, RunOptions, RunResult, Session } from './types';

// TODO(codex): hiện thực. Chữ ký dưới đây là hợp đồng công khai.

/** Chạy một đoạn code trong workspace mới. */
export function run(code: string, opts?: RunOptions): RunResult {
  return createSession().run(code, opts);
}

export function createSession(): Session {
  throw new Error('not implemented');
}

/** Parse không chạy. Lỗi cú pháp trả về trong `errors` (có pos) để editor gạch đỏ. */
export function parse(code: string): { ast: AstNode | null; errors: EngineError[] } {
  void code;
  throw new Error('not implemented');
}

/** ~200 builtin cho autocomplete/hover: tên, chữ ký, mô tả tiếng Việt 1 dòng, ví dụ. */
export interface BuiltinDoc {
  name: string;
  signature: string;
  description: string;
  example: string;
  group: 'math' | 'matrix' | 'control' | 'io' | 'plot2d' | 'plot3d' | 'numeric' | 'symbolic' | 'string';
}
export const builtinDocs: BuiltinDoc[] = [];
