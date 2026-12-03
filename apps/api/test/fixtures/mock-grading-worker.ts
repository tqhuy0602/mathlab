import { parentPort } from 'node:worker_threads';
import type { GradeResult } from '@mlab/schemas';
import type { WorkerGradeRequest, WorkerGradeResponse } from '../../src/grading-worker.js';

if (!parentPort) {
  throw new Error('Must run inside worker_threads');
}

const port = parentPort;

port.on('message', (msg: WorkerGradeRequest) => {
  if (msg.code === '__CRASH__') {
    process.exit(1);
  }

  if (msg.code === '__HANG__') {
    // Vòng lặp vô hạn mô phỏng code treo vượt timeout worker
    // eslint-disable-next-line no-constant-condition
    while (true) {
      // spin
    }
  }

  if (msg.code === '__SLOW_CPU__') {
    const end = Date.now() + 180;
    while (Date.now() < end) {
      // bận CPU trong worker thread
    }
  }

  const result: GradeResult = {
    verdict: 'accepted',
    score: 10,
    maxScore: 10,
    checks: [],
    message: 'Đúng rồi!',
    errorTags: [],
    output: msg.code,
    engineVersion: 'mock-worker',
    durationMs: 5,
  };

  const response: WorkerGradeResponse = { id: msg.id, result };
  port.postMessage(response);
});
