import {
  loadProblems as checksLoadProblems,
  type CheckSpec,
  type ProblemDef,
} from '@mlab/checks';
import type { GradeResult } from '@mlab/schemas';
import { getDefaultGradingPool } from './grading-pool.js';

export type { CheckSpec, ProblemDef };

export async function loadProblems(dir: string): Promise<ProblemDef[]> {
  return checksLoadProblems(dir);
}

export async function grade(
  problem: ProblemDef,
  code: string,
  files?: Record<string, string>,
): Promise<GradeResult> {
  return getDefaultGradingPool().grade(problem, code, files);
}
