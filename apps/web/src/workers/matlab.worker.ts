import { createSession, run, type RunOptions, type RunResult, type Session } from '@mlab/engine';

export type WorkerRequest =
  | {
      id: number;
      type: 'run';
      code: string;
      opts?: RunOptions;
    }
  | {
      id: number;
      type: 'command';
      code: string;
      opts?: RunOptions;
    }
  | {
      id: number;
      type: 'reset';
    };

export type WorkerResponse =
  | {
      id: number;
      type: 'result';
      result: RunResult;
    }
  | {
      id: number;
      type: 'reset_ok';
    };

let session: Session | null = null;

function ensureSession(): Session | null {
  if (session) return session;
  try {
    session = createSession();
    return session;
  } catch {
    return null;
  }
}

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;

  if (msg.type === 'reset') {
    try {
      session?.reset();
    } catch {
      session = null;
    }
    const resp: WorkerResponse = { id: msg.id, type: 'reset_ok' };
    self.postMessage(resp);
    return;
  }

  const start = performance.now();
  try {
    let result: RunResult;
    if (msg.type === 'run') {
      // Fresh session for every script run, preserved for follow-up Command Window commands
      session = null;
      const s = ensureSession();
      if (s) {
        result = s.run(msg.code, msg.opts);
      } else {
        result = run(msg.code, msg.opts);
      }
    } else {
      const s = ensureSession();
      if (s) {
        result = s.run(msg.code, msg.opts);
      } else {
        result = run(msg.code, msg.opts);
      }
    }
    const resp: WorkerResponse = { id: msg.id, type: 'result', result };
    self.postMessage(resp);
  } catch (err) {
    const durationMs = Math.round(performance.now() - start);
    const message =
      err instanceof Error
        ? err.message === 'not implemented'
          ? 'Engine MATLAB chưa sẵn sàng trong bản build này.'
          : err.message
        : 'Đã xảy ra lỗi khi chạy mã MATLAB.';
    const resp: WorkerResponse = {
      id: msg.id,
      type: 'result',
      result: {
        ok: false,
        output: '',
        workspace: [],
        figures: [],
        error: {
          kind: 'internal',
          message,
        },
        durationMs,
        steps: 0,
      },
    };
    self.postMessage(resp);
  }
};
