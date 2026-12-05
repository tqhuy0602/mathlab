import os from 'node:os';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { Worker } from 'node:worker_threads';
import type { ProblemDef } from '@mlab/checks';
import type { GradeResult } from '@mlab/schemas';
import type { WorkerGradeRequest, WorkerGradeResponse } from './grading-worker.js';

export const DEFAULT_GRADE_TIMEOUT_MS = 8000;
export const DEFAULT_MAX_QUEUE_SIZE = 100;

export function makeSystemErrorResult(message: string, durationMs = 0): GradeResult {
  return {
    verdict: 'system_error',
    score: 0,
    maxScore: 10,
    checks: [],
    message,
    errorTags: [],
    output: '',
    engineVersion: 'unknown',
    durationMs,
  };
}

function resolveTsxExecArgv(): string[] {
  try {
    const req = createRequire(import.meta.url);
    const tsxPath = req.resolve('tsx');
    return ['--import', pathToFileURL(tsxPath).href];
  } catch {
    return ['--import', 'tsx'];
  }
}

interface PendingTask {
  id: number;
  problem: ProblemDef;
  code: string;
  files?: Record<string, string>;
  startedAt: number;
  resolve: (result: GradeResult) => void;
}

interface WorkerSlot {
  worker: Worker;
  busy: boolean;
  currentTask: PendingTask | null;
  timer: ReturnType<typeof setTimeout> | null;
}

export interface GradingWorkerPoolOptions {
  size?: number;
  timeoutMs?: number;
  maxQueueSize?: number;
  workerUrl?: URL;
  execArgv?: string[];
}

export class GradingWorkerPool {
  readonly size: number;
  readonly timeoutMs: number;
  readonly maxQueueSize: number;
  private readonly workerUrl: URL;
  private readonly execArgv: string[];
  private readonly slots = new Set<WorkerSlot>();
  private readonly queue: PendingTask[] = [];
  private nextTaskId = 1;
  private closed = false;

  constructor(options: GradingWorkerPoolOptions = {}) {
    const cpuCount =
      typeof os.availableParallelism === 'function'
        ? os.availableParallelism()
        : os.cpus().length;
    this.size = Math.max(1, options.size ?? cpuCount - 1);
    this.timeoutMs = options.timeoutMs ?? DEFAULT_GRADE_TIMEOUT_MS;
    this.maxQueueSize = Math.max(1, options.maxQueueSize ?? DEFAULT_MAX_QUEUE_SIZE);
    this.workerUrl = options.workerUrl ?? new URL('./grading-worker.ts', import.meta.url);
    this.execArgv = options.execArgv ?? resolveTsxExecArgv();
  }

  grade(
    problem: ProblemDef,
    code: string,
    files?: Record<string, string>,
  ): Promise<GradeResult> {
    if (this.closed) {
      return Promise.resolve(
        makeSystemErrorResult('Hệ thống chấm bài đang tắt. Vui lòng thử lại sau.'),
      );
    }

    if (this.queue.length >= this.maxQueueSize) {
      return Promise.resolve(
        makeSystemErrorResult('Máy chủ chấm bài đang quá tải. Vui lòng thử lại sau ít phút.'),
      );
    }

    return new Promise<GradeResult>((resolve) => {
      const task: PendingTask = {
        id: this.nextTaskId++,
        problem,
        code,
        files,
        startedAt: Date.now(),
        resolve,
      };
      this.queue.push(task);
      this.pump();
    });
  }

  private pump(): void {
    if (this.closed || this.queue.length === 0) return;

    let slot = this.findIdleSlot();
    if (!slot && this.slots.size < this.size) {
      slot = this.spawnSlot();
    }
    if (!slot) return;

    const task = this.queue.shift();
    if (!task) return;

    this.dispatch(slot, task);
  }

  private findIdleSlot(): WorkerSlot | undefined {
    for (const slot of this.slots) {
      if (!slot.busy) return slot;
    }
    return undefined;
  }

  private spawnSlot(): WorkerSlot {
    const worker = new Worker(this.workerUrl, {
      execArgv: this.execArgv,
    });
    // Không giữ event loop treo khi server tắt đột ngột
    worker.unref();

    const slot: WorkerSlot = {
      worker,
      busy: false,
      currentTask: null,
      timer: null,
    };
    this.slots.add(slot);

    worker.on('message', (msg: WorkerGradeResponse) => {
      const task = slot.currentTask;
      if (!task || task.id !== msg.id) return;

      this.clearSlotTask(slot);
      slot.busy = false;

      if (msg.result) {
        task.resolve(msg.result);
      } else {
        task.resolve(
          makeSystemErrorResult(
            'Đã xảy ra lỗi hệ thống khi chấm bài. Lượt nộp này không được tính.',
            Date.now() - task.startedAt,
          ),
        );
      }

      this.pump();
    });

    const handleWorkerDeath = () => {
      if (!this.slots.has(slot)) return;
      this.slots.delete(slot);
      const task = slot.currentTask;
      this.clearSlotTask(slot);
      if (task) {
        task.resolve(
          makeSystemErrorResult(
            'Đã xảy ra lỗi hệ thống khi chấm bài. Lượt nộp này không được tính.',
            Date.now() - task.startedAt,
          ),
        );
      }
      this.pump();
    };

    worker.on('error', handleWorkerDeath);
    worker.on('exit', handleWorkerDeath);

    return slot;
  }

  private dispatch(slot: WorkerSlot, task: PendingTask): void {
    slot.busy = true;
    slot.currentTask = task;
    task.startedAt = Date.now();

    slot.timer = setTimeout(() => {
      if (slot.currentTask !== task) return;
      this.slots.delete(slot);
      this.clearSlotTask(slot);
      void slot.worker.terminate();
      task.resolve(
        makeSystemErrorResult(
          'Quá thời gian xử lý trên máy chủ chấm bài. Lượt nộp này không được tính.',
          Date.now() - task.startedAt,
        ),
      );
      this.pump();
    }, this.timeoutMs);
    slot.timer.unref?.();

    const payload: WorkerGradeRequest = {
      id: task.id,
      problem: task.problem,
      code: task.code,
      files: task.files,
    };
    try {
      slot.worker.postMessage(payload);
    } catch {
      this.clearSlotTask(slot);
      slot.busy = false;
      task.resolve(
        makeSystemErrorResult(
          'Đã xảy ra lỗi hệ thống khi chấm bài. Lượt nộp này không được tính.',
          Date.now() - task.startedAt,
        ),
      );
      this.pump();
    }
  }

  private clearSlotTask(slot: WorkerSlot): void {
    if (slot.timer) {
      clearTimeout(slot.timer);
      slot.timer = null;
    }
    slot.currentTask = null;
  }

  async close(): Promise<void> {
    this.closed = true;
    while (this.queue.length > 0) {
      const task = this.queue.shift()!;
      task.resolve(
        makeSystemErrorResult('Hệ thống chấm bài đã dừng trước khi xử lý xong.'),
      );
    }
    const activeSlots = Array.from(this.slots);
    this.slots.clear();
    await Promise.all(
      activeSlots.map(async (slot) => {
        const task = slot.currentTask;
        this.clearSlotTask(slot);
        if (task) {
          task.resolve(
            makeSystemErrorResult('Hệ thống chấm bài đã dừng trước khi xử lý xong.'),
          );
        }
        await slot.worker.terminate();
      }),
    );
  }
}

let defaultPool: GradingWorkerPool | null = null;

export function getDefaultGradingPool(): GradingWorkerPool {
  if (!defaultPool) {
    defaultPool = new GradingWorkerPool();
  }
  return defaultPool;
}

export async function closeDefaultGradingPool(): Promise<void> {
  if (defaultPool) {
    const pool = defaultPool;
    defaultPool = null;
    await pool.close();
  }
}
