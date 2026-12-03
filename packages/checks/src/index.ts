// HỢP ĐỒNG CÔNG KHAI của @mlab/checks. TODO(codex): hiện thực.
import type { GradeResult, CheckKind, Topic, Level } from '@mlab/schemas';

/** Một bài tập đã nạp đầy đủ từ content/problems/<slug>.md + <slug>.check.ts (CHỈ dùng ở server). */
export interface ProblemDef {
  slug: string;
  number: number;
  title: string;
  topic: Topic;
  level: Level;
  source: string;
  tags: string[];
  starter: string;
  /** file hàm phụ: tên -> starter của file đó */
  functionFiles: Record<string, string>;
  statementMd: string;
  expectedMd: string;
  hints: [string, string, string];
  /** code lời giải (khối ```matlab đầu tiên trong mục "## Lời giải") */
  solution: string;
  /** file hàm của lời giải, khối ```matlab có dòng đầu `% file: ucln.m` */
  solutionFiles: Record<string, string>;
  /** toàn bộ markdown mục "## Lời giải" (code + giải thích) */
  solutionMd: string;
  checks: CheckSpec[];
}

export interface CheckOpts {
  weight: number;
  /** Ghi đè nhãn tiếng Việt */
  label?: string;
  /** 'requirement' => nếu trượt thì verdict tổng là "Chưa đúng yêu cầu" khi mọi value-check khác đúng */
  verdict?: 'requirement';
  tol?: number;
  /** thẻ lỗi gắn khi trượt */
  tags?: string[];
}

/** Mô tả tiêu chí, JSON-safe (lưu được vào problem_versions.checks). */
export type CheckSpec =
  | ({ kind: 'value'; id: string; varName: string } & CheckOpts)
  | ({ kind: 'matrix'; id: string; varName: string } & CheckOpts)
  | ({ kind: 'function'; id: string; fn: string; cases: unknown[][]; randomCases?: number; nargout?: number } & CheckOpts)
  | ({ kind: 'output'; id: string } & CheckOpts)
  | ({ kind: 'figure'; id: string; expect: FigureExpect } & CheckOpts)
  | ({ kind: 'surface'; id: string; samples?: number } & CheckOpts)
  | ({ kind: 'symbolic'; id: string; varName: string; points?: number } & CheckOpts)
  | ({ kind: 'ast'; id: string; rule: 'uses' | 'notCalls' | 'calls'; names: string[] } & CheckOpts)
  | ({ kind: 'input'; id: string; inputSets: string[][]; varNames: string[] } & CheckOpts);

export interface FigureExpect {
  figures?: number;
  lines?: number;
  colors?: string[];
  lineStyles?: string[];
  xlabel?: boolean;
  ylabel?: boolean;
  title?: boolean;
  legend?: boolean;
  grid?: boolean;
  subplots?: number;
}

export declare const check: {
  value(varName: string, o: CheckOpts): CheckSpec;
  matrix(varName: string, o: CheckOpts): CheckSpec;
  fn(fn: string, cases: unknown[][], o: CheckOpts & { randomCases?: number; nargout?: number }): CheckSpec;
  output(o: CheckOpts): CheckSpec;
  figure(expect: FigureExpect, o: CheckOpts): CheckSpec;
  surface(o: CheckOpts & { samples?: number }): CheckSpec;
  symbolic(varName: string, o: CheckOpts & { points?: number }): CheckSpec;
  input(inputSets: string[][], varNames: string[], o: CheckOpts): CheckSpec;
  ast: {
    uses(names: string | string[], o: CheckOpts): CheckSpec;
    calls(names: string[], o: CheckOpts): CheckSpec;
    notCalls(names: string[], o: CheckOpts): CheckSpec;
  };
};
export declare function defineChecks(specs: CheckSpec[]): CheckSpec[];

/** Đọc thư mục content/problems -> danh sách ProblemDef (sắp theo number). */
export declare function loadProblems(dir: string): Promise<ProblemDef[]>;

/**
 * Chấm: chạy lời giải mẫu để lấy giá trị mong đợi, chạy code người dùng, so từng tiêu chí.
 * Không bao giờ throw: lỗi nội bộ => verdict 'system_error'.
 */
export declare function grade(problem: ProblemDef, code: string, files?: Record<string, string>): GradeResult;

export type { CheckKind };
