import type { RunOptions, RunResult } from '@mlab/engine';
import type { WorkerRequest, WorkerResponse } from '../workers/matlab.worker';

const DEFAULT_HARD_TIMEOUT_MS = 10_000;

export class MatlabWorkerRunner {
  private worker: Worker | null = null;
  private reqId = 0;
  private pending: {
    id: number;
    resolve: (res: RunResult) => void;
    timer: ReturnType<typeof setTimeout>;
  } | null = null;

  private ensureWorker(): Worker {
    if (!this.worker) {
      this.worker = new Worker(
        new URL('../workers/matlab.worker.ts', import.meta.url),
        { type: 'module' },
      );
      this.worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
        const msg = e.data;
        if (msg.type === 'result' && this.pending && this.pending.id === msg.id) {
          clearTimeout(this.pending.timer);
          const { resolve } = this.pending;
          this.pending = null;
          resolve(msg.result);
        }
      };
      this.worker.onerror = (err) => {
        if (this.pending) {
          clearTimeout(this.pending.timer);
          const { resolve } = this.pending;
          this.pending = null;
          resolve({
            ok: false,
            output: '',
            workspace: [],
            figures: [],
            error: {
              kind: 'internal',
              message: err.message || 'Lỗi trong Web Worker thực thi MATLAB.',
            },
            durationMs: 0,
            steps: 0,
          });
        }
        this.terminateWorkerOnly();
      };
    }
    return this.worker;
  }

  private terminateWorkerOnly(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
  }

  private execute(type: 'run' | 'command', code: string, opts?: RunOptions): Promise<RunResult> {
    if (this.pending) {
      this.stop('Đã hủy lượt chạy trước đó.');
    }

    const worker = this.ensureWorker();
    const id = ++this.reqId;
    const hardTimeout = Math.max(opts?.timeoutMs ?? 5000, 1000) + 5000;
    const effectiveTimeout = Math.min(hardTimeout, DEFAULT_HARD_TIMEOUT_MS);

    return new Promise<RunResult>((resolve) => {
      const timer = setTimeout(() => {
        this.pending = null;
        this.terminateWorkerOnly();
        resolve({
          ok: false,
          output: '',
          workspace: [],
          figures: [],
          error: {
            kind: 'timeout',
            message:
              'Code chạy quá thời gian cho phép. Kiểm tra điều kiện dừng của vòng lặp.',
          },
          durationMs: effectiveTimeout,
          steps: 0,
        });
      }, effectiveTimeout);

      this.pending = { id, resolve, timer };

      const req: WorkerRequest = {
        id,
        type,
        code,
        opts: {
          timeoutMs: 5000,
          maxSteps: 5_000_000,
          ...opts,
        },
      };
      worker.postMessage(req);
    });
  }

  runScript(code: string, opts?: RunOptions): Promise<RunResult> {
    return this.execute('run', code, opts);
  }

  runCommand(code: string, opts?: RunOptions): Promise<RunResult> {
    return this.execute('command', code, opts);
  }

  stop(reason = 'Đã dừng chạy theo yêu cầu.'): void {
    if (this.pending) {
      clearTimeout(this.pending.timer);
      const { resolve } = this.pending;
      this.pending = null;
      this.terminateWorkerOnly();
      resolve({
        ok: false,
        output: '',
        workspace: [],
        figures: [],
        error: {
          kind: 'timeout',
          message: reason,
        },
        durationMs: 0,
        steps: 0,
      });
    }
  }

  dispose(): void {
    if (this.pending) {
      clearTimeout(this.pending.timer);
      this.pending = null;
    }
    this.terminateWorkerOnly();
  }
}
