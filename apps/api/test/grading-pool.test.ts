import { describe, it, expect, afterEach } from 'vitest';
import { GradingWorkerPool } from '../src/grading-pool.js';
import { MOCK_PROBLEMS } from './helpers.js';

const MOCK_WORKER_URL = new URL('./fixtures/mock-grading-worker.ts', import.meta.url);
const SAMPLE_PROBLEM = MOCK_PROBLEMS[0]!;

describe('GradingWorkerPool (worker_threads)', () => {
  let pool: GradingWorkerPool | null = null;

  afterEach(async () => {
    if (pool) {
      await pool.close();
      pool = null;
    }
  });

  it('chạy grade trong worker thread mà không chặn event loop chính', async () => {
    pool = new GradingWorkerPool({
      size: 2,
      timeoutMs: 3000,
      workerUrl: MOCK_WORKER_URL,
    });

    // Làm nóng worker lần đầu (nạp tsx)
    const warm = await pool.grade(SAMPLE_PROBLEM, 'warm');
    expect(warm.verdict).toBe('accepted');

    // Chạy tác vụ CPU nặng 180ms trong worker, đồng thời kiểm tra timer ở main thread vẫn chạy kịp
    let ticks = 0;
    const interval = setInterval(() => {
      ticks++;
    }, 20);

    const res = await pool.grade(SAMPLE_PROBLEM, '__SLOW_CPU__');
    clearInterval(interval);

    expect(res.verdict).toBe('accepted');
    expect(ticks).toBeGreaterThanOrEqual(4);
  });

  it('worker treo quá timeout -> chấm dứt worker, trả verdict system_error và phục hồi cho lượt sau', async () => {
    pool = new GradingWorkerPool({
      size: 1,
      timeoutMs: 1200,
      workerUrl: MOCK_WORKER_URL,
    });

    const timedOut = await pool.grade(SAMPLE_PROBLEM, '__HANG__');
    expect(timedOut.verdict).toBe('system_error');
    expect(timedOut.score).toBe(0);

    // Worker mới trên cùng pool vẫn chấm bình thường
    const recovered = await pool.grade(SAMPLE_PROBLEM, 'after_hang');
    expect(recovered.verdict).toBe('accepted');
    expect(recovered.output).toBe('after_hang');
  });

  it('worker chết bất ngờ -> trả verdict system_error và phục hồi cho lượt sau', async () => {
    pool = new GradingWorkerPool({
      size: 1,
      timeoutMs: 3000,
      workerUrl: MOCK_WORKER_URL,
    });

    const crashed = await pool.grade(SAMPLE_PROBLEM, '__CRASH__');
    expect(crashed.verdict).toBe('system_error');
    expect(crashed.score).toBe(0);

    const next = await pool.grade(SAMPLE_PROBLEM, 'recovered');
    expect(next.verdict).toBe('accepted');
    expect(next.output).toBe('recovered');
  });
});
