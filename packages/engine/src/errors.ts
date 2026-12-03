import type { EngineError, EngineErrorKind, SourcePos } from './types';

export class MatlabError extends Error {
  readonly detail: EngineError;

  constructor(kind: EngineErrorKind, readonly reason: string, pos?: SourcePos, tag?: string, file?: string) {
    const location = pos ? (file ? `${file}, dòng ${pos.line}: ` : `Dòng ${pos.line}: `) : '';
    super(location + reason);
    this.detail = { kind, message: this.message, ...(pos && { pos }), ...(tag && { tag }) };
  }
}

export function syntax(message: string, pos: SourcePos): never {
  throw new MatlabError('syntax', message, pos);
}

export function runtime(message: string, pos?: SourcePos, tag?: string): never {
  throw new MatlabError('runtime', message, pos, tag);
}

export function errorDetail(error: unknown): EngineError {
  if (error instanceof MatlabError) return error.detail;
  return { kind: 'internal', message: 'Engine gặp lỗi nội bộ. Bạn hãy thử chạy lại.' };
}

export class Budget {
  readonly start = Date.now();
  private readonly deadline: number;
  steps = 0;

  constructor(private readonly maxSteps = 5_000_000, timeoutMs = 5000) {
    this.deadline = this.start + timeoutMs;
  }

  tick(pos?: SourcePos, count = 1): void {
    this.steps += count;
    if (this.steps > this.maxSteps || Date.now() >= this.deadline) {
      this.stop(pos);
    }
  }

  stop(pos?: SourcePos): never {
    throw new MatlabError('timeout', 'Code chạy quá thời gian hoặc giới hạn bước. Kiểm tra điều kiện dừng của vòng lặp và kích thước dữ liệu.', pos);
  }
}
