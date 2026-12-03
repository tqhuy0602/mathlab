// HỢP ĐỒNG DÙNG CHUNG web <-> api <-> checks. Mọi request/response API đi qua các schema này.
import { z } from 'zod';

// ---------- Danh mục ----------
export const TOPICS = ['basic', 'matrix', 'loop', 'func', 'plot2d', 'plot3d', 'symbolic'] as const;
export const Topic = z.enum(TOPICS);
export type Topic = z.infer<typeof Topic>;
export const TOPIC_LABELS: Record<Topic, string> = {
  basic: 'Cơ bản',
  matrix: 'Ma trận',
  loop: 'Vòng lặp',
  func: 'Hàm',
  plot2d: 'Vẽ 2D',
  plot3d: 'Vẽ 3D',
  symbolic: 'Symbolic',
};
/** 1 = Dễ, 2 = Vừa, 3 = Khó */
export const Level = z.union([z.literal(1), z.literal(2), z.literal(3)]);
export type Level = z.infer<typeof Level>;
export const LEVEL_LABELS: Record<Level, string> = { 1: 'Dễ', 2: 'Vừa', 3: 'Khó' };

export const Role = z.enum(['student', 'ta', 'admin']);
export type Role = z.infer<typeof Role>;

// ---------- Chấm bài (mục 6) ----------
export const Verdict = z.enum([
  'accepted', // Đúng
  'partial', // Sai một phần
  'wrong', // Sai kết quả
  'requirement', // Chưa đúng yêu cầu
  'syntax_error', // Lỗi cú pháp
  'runtime_error', // Lỗi khi chạy
  'timeout', // Quá thời gian
  'system_error', // Lỗi hệ thống
]);
export type Verdict = z.infer<typeof Verdict>;
export const VERDICT_LABELS: Record<Verdict, string> = {
  accepted: 'Đúng',
  partial: 'Sai một phần',
  wrong: 'Sai kết quả',
  requirement: 'Chưa đúng yêu cầu',
  syntax_error: 'Lỗi cú pháp',
  runtime_error: 'Lỗi khi chạy',
  timeout: 'Quá thời gian',
  system_error: 'Lỗi hệ thống',
};

export const CheckKind = z.enum(['value', 'matrix', 'function', 'output', 'figure', 'surface', 'symbolic', 'ast', 'input']);
export type CheckKind = z.infer<typeof CheckKind>;

export const CheckResult = z.object({
  id: z.string(),
  kind: CheckKind,
  /** Tên tiêu chí tiếng Việt, vd. "Biến S = 2450" */
  label: z.string(),
  passed: z.boolean(),
  score: z.number(),
  maxScore: z.number(),
  /** Chỉ có khi sai */
  expected: z.string().optional(),
  actual: z.string().optional(),
  explanation: z.string().optional(),
  hint: z.string().optional(),
  errorTags: z.array(z.string()).default([]),
});
export type CheckResult = z.infer<typeof CheckResult>;

export const GradeResult = z.object({
  verdict: Verdict,
  /** thang 10, làm tròn 0.25 */
  score: z.number(),
  maxScore: z.literal(10),
  checks: z.array(CheckResult),
  /** câu tóm tắt theo microcopy mục 13 */
  message: z.string(),
  errorTags: z.array(z.string()),
  /** output Command Window của lần chạy chính (để hiện) */
  output: z.string(),
  engineVersion: z.string(),
  durationMs: z.number(),
});
export type GradeResult = z.infer<typeof GradeResult>;

// ---------- Bài tập ----------
export const ProblemStatus = z.enum(['todo', 'attempted', 'solved']);
export type ProblemStatus = z.infer<typeof ProblemStatus>;

export const ProblemSummary = z.object({
  slug: z.string(),
  number: z.number().int(),
  title: z.string(),
  topic: Topic,
  level: Level,
  source: z.string(),
  tags: z.array(z.string()),
  /** % lượt nộp đầu tiên đúng, null nếu chưa có ai nộp */
  acceptanceRate: z.number().nullable(),
  status: ProblemStatus,
  /** 2 dòng đầu đề bài, dạng text thuần (cho tooltip) */
  excerpt: z.string(),
});
export type ProblemSummary = z.infer<typeof ProblemSummary>;

export const HintPublic = z.object({
  level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  title: z.string(), // "Ý tưởng" | "Hàm nên dùng" | "Khung code"
  unlocked: z.boolean(),
  /** chỉ có khi unlocked */
  body: z.string().optional(),
});

export const ProblemDetail = ProblemSummary.extend({
  statementMd: z.string(),
  expectedMd: z.string(),
  starter: z.string(),
  /** file hàm phụ cần tạo, vd. ['ucln.m'] (rỗng với bài script) */
  functionFiles: z.array(z.string()),
  /** có dùng input() không -> hiện tab Input */
  usesInput: z.boolean(),
  hints: z.array(HintPublic),
  /** tiêu chí công khai: chỉ nhãn + trọng số, KHÔNG có giá trị mong đợi */
  publicChecks: z.array(z.object({ id: z.string(), kind: CheckKind, label: z.string(), maxScore: z.number() })),
  solutionSeen: z.boolean(),
  /** chỉ có khi solutionSeen hoặc đã giải */
  solutionMd: z.string().optional(),
  prevSlug: z.string().nullable(),
  nextSlug: z.string().nullable(),
  bestScore: z.number().nullable(),
});
export type ProblemDetail = z.infer<typeof ProblemDetail>;

export const ProblemListQuery = z.object({
  topic: z.string().optional(), // "loop,func"
  level: z.coerce.number().int().min(1).max(3).optional(),
  status: ProblemStatus.optional(),
  source: z.string().optional(),
  q: z.string().optional(),
  sort: z.enum(['number', 'title', 'acceptance', 'level']).default('number'),
});
export type ProblemListQuery = z.infer<typeof ProblemListQuery>;

export const ProblemListResponse = z.object({
  items: z.array(ProblemSummary),
  total: z.number(),
  progress: z.object({
    solved: z.number(),
    total: z.number(),
    byLevel: z.object({ 1: z.tuple([z.number(), z.number()]), 2: z.tuple([z.number(), z.number()]), 3: z.tuple([z.number(), z.number()]) }),
  }),
});
export type ProblemListResponse = z.infer<typeof ProblemListResponse>;

// ---------- Nộp bài ----------
export const SubmitRequest = z.object({
  slug: z.string(),
  code: z.string().max(20000),
  /** nội dung các file hàm phụ */
  files: z.record(z.string(), z.string().max(20000)).default({}),
});
export type SubmitRequest = z.infer<typeof SubmitRequest>;

export const Submission = z.object({
  id: z.string(),
  slug: z.string(),
  code: z.string(),
  files: z.record(z.string(), z.string()),
  status: z.enum(['queued', 'running', 'done']),
  result: GradeResult.nullable(),
  xpAwarded: z.number(),
  createdAt: z.string(),
});
export type Submission = z.infer<typeof Submission>;

export const SubmissionListItem = Submission.pick({ id: true, status: true, createdAt: true }).extend({
  verdict: Verdict.nullable(),
  score: z.number().nullable(),
});

// ---------- Auth & người dùng ----------
export const LoginRequest = z.object({
  username: z.string().min(1).max(64),
  password: z.string().min(1).max(256),
  remember: z.boolean().default(false),
});
export const LoginResponse = z.object({ mustChangePassword: z.boolean(), user: z.lazy(() => Me) });

export const ChangePasswordRequest = z.object({
  oldPassword: z.string(),
  newPassword: z.string().min(8).max(256),
});

export const Me = z.object({
  id: z.string(),
  username: z.string(),
  displayName: z.string().nullable(),
  role: Role,
  mustChangePassword: z.boolean(),
  xp: z.number(),
  level: z.number(),
  /** XP cần để lên level kế tiếp (tổng) */
  nextLevelXp: z.number(),
  streak: z.number(),
  examDate: z.string().nullable(),
});
export type Me = z.infer<typeof Me>;

export const SessionInfo = z.object({
  id: z.string(),
  createdAt: z.string(),
  lastSeenAt: z.string(),
  ip: z.string().nullable(),
  userAgent: z.string().nullable(),
  current: z.boolean(),
});

// ---------- Quản trị ----------
export const AdminUser = z.object({
  id: z.string(),
  username: z.string(),
  displayName: z.string().nullable(),
  cohort: z.string().nullable(),
  role: Role,
  status: z.enum(['active', 'locked', 'deleted']),
  lastLoginAt: z.string().nullable(),
  expiresAt: z.string().nullable(),
  mustChangePassword: z.boolean(),
});
export const CreateUserRequest = z.object({
  username: z.string().min(1).max(64).regex(/^[a-zA-Z0-9._-]+$/),
  displayName: z.string().max(100).optional(),
  cohort: z.string().max(50).optional(),
  role: Role.default('student'),
  expiresAt: z.string().datetime().optional(),
});
export const CreateUserResponse = z.object({ user: AdminUser, tempPassword: z.string() });
export const ImportPreviewRow = z.object({
  line: z.number(),
  username: z.string(),
  displayName: z.string().nullable(),
  cohort: z.string().nullable(),
  role: Role,
  error: z.string().nullable(),
});

// ---------- Lỗi ----------
export const ApiError = z.object({ error: z.object({ code: z.string(), message: z.string() }) });
export type ApiError = z.infer<typeof ApiError>;

// ---------- XP / level (mục 7) ----------
export const XP_BY_LEVEL: Record<Level, number> = { 1: 10, 2: 20, 3: 35 };
/** Level L cần 25·L·(L−1) XP */
export function levelFromXp(xp: number): { level: number; nextLevelXp: number } {
  let L = 1;
  while (25 * (L + 1) * L <= xp) L++;
  return { level: L, nextLevelXp: 25 * (L + 1) * L };
}
/** XP cho lần giải đúng đầu tiên: −20%/gợi ý, sàn 40%, 0 nếu đã xem lời giải */
export function solveXp(level: Level, hintsUsed: number, solutionSeen: boolean): number {
  if (solutionSeen) return 0;
  const factor = Math.max(0.4, 1 - 0.2 * hintsUsed);
  return Math.round(XP_BY_LEVEL[level] * factor);
}
