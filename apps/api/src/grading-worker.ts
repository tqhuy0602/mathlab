import { parentPort } from 'node:worker_threads';
import { grade as checksGrade, type ProblemDef } from '@mlab/checks';
import type { GradeResult } from '@mlab/schemas';

export interface WorkerGradeRequest {
  id: number;
  problem: ProblemDef;
  code: string;
  files?: Record<string, string>;
}

export interface WorkerGradeResponse {
  id: number;
  result?: GradeResult;
  error?: string;
}

if (!parentPort) {
  throw new Error('grading-worker phải được chạy trong worker_threads.');
}

const port = parentPort;

port.on('message', (msg: WorkerGradeRequest) => {
  try {
    const result = checksGrade(msg.problem, msg.code, msg.files);
    const response: WorkerGradeResponse = { id: msg.id, result };
    port.postMessage(response);
  } catch (err) {
    const response: WorkerGradeResponse = {
      id: msg.id,
      error: err instanceof Error ? err.message : String(err),
    };
    port.postMessage(response);
  }
});
