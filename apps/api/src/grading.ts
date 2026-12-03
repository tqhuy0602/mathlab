import {
  grade as checksGrade,
  loadProblems as checksLoadProblems,
  type CheckSpec,
  type ProblemDef,
} from '@mlab/checks';
import type { GradeResult } from '@mlab/schemas';

export type { CheckSpec, ProblemDef };

export async function loadProblems(dir: string): Promise<ProblemDef[]> {
  return checksLoadProblems(dir);
}

export function grade(
  problem: ProblemDef,
  code: string,
  files?: Record<string, string>,
): GradeResult {
  return checksGrade(problem, code, files);
}
