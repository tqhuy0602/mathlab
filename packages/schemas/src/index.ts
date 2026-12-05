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

export const PlanTier = z.enum(['free', 'premium']);
export type PlanTier = z.infer<typeof PlanTier>;

export const PremiumBillingCycle = z.enum(['monthly', 'semester', 'yearly']);
export type PremiumBillingCycle = z.infer<typeof PremiumBillingCycle>;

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
  /** bài nâng cao thuộc gói Premium */
  premium: z.boolean().default(false),
  /** đang bị khóa đối với người dùng hiện tại (premium && !isPremium) */
  locked: z.boolean().default(false),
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
  /** nội dung khung mẫu cho các file hàm phụ */
  starterFiles: z.record(z.string(), z.string()).optional(),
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

export const MATLAB_FILENAME_RE = /^[A-Za-z_]\w*\.m$/;
export const MAX_CODE_LENGTH = 20000;
export const MAX_FUNCTION_FILES = 20;

export const FunctionFilesMap = z
  .record(
    z.string().regex(MATLAB_FILENAME_RE, 'Tên file hàm phụ không hợp lệ (chỉ nhận dạng ten_ham.m)'),
    z.string().max(MAX_CODE_LENGTH, `Nội dung file không được vượt quá ${MAX_CODE_LENGTH} ký tự`),
  )
  .refine(
    (files) => Object.keys(files).length <= MAX_FUNCTION_FILES,
    `Tối đa ${MAX_FUNCTION_FILES} file hàm phụ`,
  );

// ---------- Nộp bài ----------
export const SubmitRequest = z.object({
  slug: z.string().min(1, 'Thiếu mã bài tập'),
  code: z.string().max(MAX_CODE_LENGTH, `Mã nguồn không được vượt quá ${MAX_CODE_LENGTH} ký tự`),
  /** nội dung các file hàm phụ */
  files: FunctionFilesMap.default({}),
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
  username: z.string().trim().min(1).max(64),
  password: z.string().min(1).max(256),
  remember: z.boolean().default(false),
});
export const LoginResponse = z.object({ mustChangePassword: z.boolean(), user: z.lazy(() => Me) });

export const ChangePasswordRequest = z.object({
  oldPassword: z.string().min(1).max(256),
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
  plan: PlanTier,
  isPremium: z.boolean(),
  premiumUntil: z.string().nullable(),
  premiumCycle: PremiumBillingCycle.nullable(),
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

// ---------- Đăng ký & Quên mật khẩu ----------
export const RequestReviewStatus = z.enum(['pending', 'approved', 'rejected']);
export type RequestReviewStatus = z.infer<typeof RequestReviewStatus>;

export const USERNAME_PATTERN = /^[a-zA-Z0-9._-]+$/;

export const RegisterRequest = z.object({
  fullName: z.string().trim().min(2, 'Họ và tên cần ít nhất 2 ký tự').max(100),
  school: z.string().trim().min(2, 'Vui lòng chọn hoặc nhập trường / đơn vị').max(120),
  username: z
    .string()
    .trim()
    .min(3, 'Tên đăng nhập cần ít nhất 3 ký tự')
    .max(64)
    .regex(USERNAME_PATTERN, 'Tên đăng nhập chỉ gồm chữ không dấu, số và ký tự . _ -'),
  transferNote: z.string().trim().max(200).optional(),
  paymentConfirmed: z.literal(true, {
    errorMap: () => ({ message: 'Vui lòng xác nhận bạn đã chuyển tiền trước khi gửi.' }),
  }),
});
export type RegisterRequest = z.infer<typeof RegisterRequest>;

export const RegisterResponse = z.object({
  id: z.string(),
  referenceCode: z.string(),
  claimCode: z.string(),
  username: z.string(),
  fullName: z.string(),
  school: z.string(),
  status: RequestReviewStatus,
  paymentConfirmedAt: z.string(),
  createdAt: z.string(),
});
export type RegisterResponse = z.infer<typeof RegisterResponse>;

export const RequestStatusLookup = z.object({
  username: z.string().trim().min(1).max(64),
  claimCode: z.string().trim().min(4).max(64),
});
export type RequestStatusLookup = z.infer<typeof RequestStatusLookup>;

export const RegistrationStatusResponse = z.object({
  id: z.string(),
  referenceCode: z.string(),
  username: z.string(),
  fullName: z.string(),
  school: z.string(),
  status: RequestReviewStatus,
  paymentConfirmedAt: z.string(),
  createdAt: z.string(),
  reviewedAt: z.string().nullable(),
  rejectReason: z.string().nullable(),
  issuedPassword: z.string().nullable(),
  passwordClaimed: z.boolean(),
});
export type RegistrationStatusResponse = z.infer<typeof RegistrationStatusResponse>;

export const ForgotPasswordRequest = z.object({
  username: z.string().trim().min(1, 'Vui lòng nhập tên đăng nhập').max(64),
  fullName: z.string().trim().max(100).optional(),
  note: z.string().trim().max(200).optional(),
});
export type ForgotPasswordRequest = z.infer<typeof ForgotPasswordRequest>;

export const ForgotPasswordResponse = z.object({
  id: z.string(),
  referenceCode: z.string(),
  claimCode: z.string(),
  username: z.string(),
  status: RequestReviewStatus,
  createdAt: z.string(),
});
export type ForgotPasswordResponse = z.infer<typeof ForgotPasswordResponse>;

export const ForgotPasswordStatusResponse = z.object({
  id: z.string(),
  referenceCode: z.string(),
  username: z.string(),
  status: RequestReviewStatus,
  createdAt: z.string(),
  reviewedAt: z.string().nullable(),
  rejectReason: z.string().nullable(),
  issuedPassword: z.string().nullable(),
  passwordClaimed: z.boolean(),
});
export type ForgotPasswordStatusResponse = z.infer<typeof ForgotPasswordStatusResponse>;

export const AdminRegistrationRequest = z.object({
  id: z.string(),
  referenceCode: z.string(),
  username: z.string(),
  fullName: z.string(),
  school: z.string(),
  transferNote: z.string().nullable(),
  status: RequestReviewStatus,
  paymentConfirmedAt: z.string(),
  createdAt: z.string(),
  reviewedAt: z.string().nullable(),
  reviewedByUsername: z.string().nullable(),
  rejectReason: z.string().nullable(),
  createdUserId: z.string().nullable(),
});
export type AdminRegistrationRequest = z.infer<typeof AdminRegistrationRequest>;

export const AdminPasswordResetRequest = z.object({
  id: z.string(),
  referenceCode: z.string(),
  userId: z.string(),
  username: z.string(),
  userDisplayName: z.string().nullable(),
  userCohort: z.string().nullable(),
  fullName: z.string().nullable(),
  note: z.string().nullable(),
  status: RequestReviewStatus,
  createdAt: z.string(),
  reviewedAt: z.string().nullable(),
  reviewedByUsername: z.string().nullable(),
  rejectReason: z.string().nullable(),
});
export type AdminPasswordResetRequest = z.infer<typeof AdminPasswordResetRequest>;

export const RejectRequestBody = z.object({
  reason: z.string().trim().max(300).optional(),
});
export type RejectRequestBody = z.infer<typeof RejectRequestBody>;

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
  plan: PlanTier,
  premiumUntil: z.string().nullable(),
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

// ---------- Premium, AI Tutor, Exam Simulation & Analytics ----------
export const PREMIUM_MONTHLY_PRICE_VND = 50000;

export const PremiumSubscribeRequest = z.object({
  cycle: PremiumBillingCycle.default('monthly'),
});
export type PremiumSubscribeRequest = z.infer<typeof PremiumSubscribeRequest>;

export const PremiumStatusResponse = z.object({
  plan: PlanTier,
  isPremium: z.boolean(),
  premiumUntil: z.string().nullable(),
  premiumCycle: PremiumBillingCycle.nullable(),
});
export type PremiumStatusResponse = z.infer<typeof PremiumStatusResponse>;

export const CreatePremiumOrderRequest = z.object({
  transferNote: z.string().trim().max(200).optional(),
  paymentConfirmed: z.literal(true, {
    errorMap: () => ({ message: 'Vui lòng xác nhận bạn đã chuyển 50.000đ qua mã QR trước khi gửi.' }),
  }),
});
export type CreatePremiumOrderRequest = z.infer<typeof CreatePremiumOrderRequest>;

export const PremiumOrderSummary = z.object({
  id: z.string(),
  referenceCode: z.string(),
  amountVnd: z.number().int(),
  durationMonths: z.number().int(),
  transferNote: z.string().nullable(),
  status: RequestReviewStatus,
  paymentConfirmedAt: z.string(),
  createdAt: z.string(),
  reviewedAt: z.string().nullable(),
  rejectReason: z.string().nullable(),
  activatedUntil: z.string().nullable(),
});
export type PremiumOrderSummary = z.infer<typeof PremiumOrderSummary>;

export const AdminPremiumRequest = z.object({
  id: z.string(),
  referenceCode: z.string(),
  userId: z.string(),
  username: z.string(),
  userDisplayName: z.string().nullable(),
  userCohort: z.string().nullable(),
  amountVnd: z.number().int(),
  durationMonths: z.number().int(),
  transferNote: z.string().nullable(),
  status: RequestReviewStatus,
  paymentConfirmedAt: z.string(),
  createdAt: z.string(),
  reviewedAt: z.string().nullable(),
  reviewedByUsername: z.string().nullable(),
  rejectReason: z.string().nullable(),
  activatedUntil: z.string().nullable(),
});
export type AdminPremiumRequest = z.infer<typeof AdminPremiumRequest>;

export const AiTutorMode = z.enum(['explain', 'hint', 'debug', 'optimize', 'chat']);
export type AiTutorMode = z.infer<typeof AiTutorMode>;

export const AI_TUTOR_LIMITS = {
  message: 2000,
  lastError: 2000,
  failedCheck: 300,
  failedChecks: 20,
  historyTurns: 6,
  historyMessage: 4000,
} as const;

export const AiTutorRequest = z.object({
  slug: z.string().min(1),
  mode: AiTutorMode,
  code: z.string().max(20000).default(''),
  files: z.record(z.string(), z.string().max(20000)).default({}),
  message: z.string().trim().max(AI_TUTOR_LIMITS.message).optional(),
  lastError: z.string().max(AI_TUTOR_LIMITS.lastError).optional(),
  lastVerdict: Verdict.nullable().optional(),
  failedChecks: z.array(z.string().max(AI_TUTOR_LIMITS.failedCheck))
    .max(AI_TUTOR_LIMITS.failedChecks).optional(),
  history: z.array(z.object({
      role: z.enum(['user', 'assistant']),
      content: z.string().trim().min(1).max(AI_TUTOR_LIMITS.historyMessage),
    }))
    .max(AI_TUTOR_LIMITS.historyTurns)
    .default([]),
});
export type AiTutorRequest = z.input<typeof AiTutorRequest>;

export const AiTutorResponse = z.object({
  mode: AiTutorMode,
  provider: z.enum(['ollama', 'gemini', 'openai', 'builtin']),
  title: z.string(),
  contentMd: z.string(),
  tips: z.array(z.string()),
  suggestedCode: z.string().optional(),
});
export type AiTutorResponse = z.infer<typeof AiTutorResponse>;

export const ExamMode = z.enum(['standard', 'quick', 'hard']);
export type ExamMode = z.infer<typeof ExamMode>;

export const EXAM_MAX_SCORE = 10;
export const EXAM_MODE_CONFIG = {
  standard: { title: 'Đề thi thử chuẩn cuối kỳ', durationMinutes: 60, levelTargets: [1, 2, 2, 3] },
  quick: { title: 'Thi thử nhanh (30 phút)', durationMinutes: 30, levelTargets: [1, 2] },
  hard: { title: 'Thử thách thực hành nâng cao', durationMinutes: 75, levelTargets: [2, 2, 3, 3] },
} as const satisfies Record<ExamMode, {
  title: string;
  durationMinutes: number;
  levelTargets: readonly Level[];
}>;

export const StartExamRequest = z.object({
  mode: ExamMode.default('standard'),
  topics: z.array(Topic).max(7).optional(),
});
export type StartExamRequest = z.infer<typeof StartExamRequest>;

export const SaveExamDraftRequest = z.object({
  slug: z.string().min(1),
  code: z.string().max(MAX_CODE_LENGTH, `Mã nguồn không được vượt quá ${MAX_CODE_LENGTH} ký tự`),
  files: FunctionFilesMap.default({}),
});
export type SaveExamDraftRequest = z.infer<typeof SaveExamDraftRequest>;

export const ExamAnswerDraft = z.object({
  code: z.string(),
  files: z.record(z.string(), z.string()),
});
export type ExamAnswerDraft = z.infer<typeof ExamAnswerDraft>;

export const ExamQuestionSummary = z.object({
  index: z.number().int(),
  slug: z.string(),
  number: z.number().int(),
  title: z.string(),
  topic: Topic,
  level: Level,
  weight: z.number(),
  statementMd: z.string(),
  expectedMd: z.string(),
  starter: z.string(),
  functionFiles: z.array(z.string()),
  starterFiles: z.record(z.string(), z.string()).optional(),
  usesInput: z.boolean(),
  publicChecks: z.array(
    z.object({ id: z.string(), kind: CheckKind, label: z.string(), maxScore: z.number() }),
  ),
});
export type ExamQuestionSummary = z.infer<typeof ExamQuestionSummary>;

export const ExamQuestionResult = z.object({
  slug: z.string(),
  number: z.number().int(),
  title: z.string(),
  topic: Topic,
  level: Level,
  weight: z.number(),
  rawScore: z.number(),
  weightedScore: z.number(),
  verdict: Verdict,
  message: z.string(),
  checks: z.array(CheckResult),
  errorTags: z.array(z.string()).optional(),
});
export type ExamQuestionResult = z.infer<typeof ExamQuestionResult>;

export const ExamSessionDetail = z.object({
  id: z.string(),
  mode: ExamMode,
  title: z.string(),
  status: z.enum(['in_progress', 'submitted']),
  durationMinutes: z.number().int(),
  startedAt: z.string(),
  endsAt: z.string(),
  serverNow: z.string(),
  submittedAt: z.string().nullable(),
  totalScore: z.number().nullable(),
  maxScore: z.number(),
  questions: z.array(ExamQuestionSummary),
  answers: z.record(z.string(), ExamAnswerDraft),
  results: z.array(ExamQuestionResult).nullable(),
});
export type ExamSessionDetail = z.infer<typeof ExamSessionDetail>;

export const ExamHistoryItem = z.object({
  id: z.string(),
  mode: ExamMode,
  title: z.string(),
  status: z.enum(['in_progress', 'submitted']),
  durationMinutes: z.number().int(),
  startedAt: z.string(),
  endsAt: z.string(),
  submittedAt: z.string().nullable(),
  totalScore: z.number().nullable(),
  maxScore: z.number(),
  questionCount: z.number().int(),
});
export type ExamHistoryItem = z.infer<typeof ExamHistoryItem>;

export const TopicAnalyticsItem = z.object({
  topic: Topic,
  label: z.string(),
  totalProblems: z.number().int(),
  solvedProblems: z.number().int(),
  attemptedProblems: z.number().int(),
  completionRate: z.number(),
  avgScore: z.number().nullable(),
  firstTryRate: z.number().nullable(),
  masteryScore: z.number(),
  status: z.enum(['strong', 'developing', 'weak', 'unstarted']),
});
export type TopicAnalyticsItem = z.infer<typeof TopicAnalyticsItem>;

export const LevelAnalyticsItem = z.object({
  level: Level,
  label: z.string(),
  solved: z.number().int(),
  total: z.number().int(),
  avgScore: z.number().nullable(),
});
export type LevelAnalyticsItem = z.infer<typeof LevelAnalyticsItem>;

export const ErrorTagAnalyticsItem = z.object({
  tag: z.string(),
  label: z.string(),
  count: z.number().int(),
  tip: z.string(),
});
export type ErrorTagAnalyticsItem = z.infer<typeof ErrorTagAnalyticsItem>;

export const ActivityDayItem = z.object({
  date: z.string(),
  submissions: z.number().int(),
  accepted: z.number().int(),
});
export type ActivityDayItem = z.infer<typeof ActivityDayItem>;

export const RecommendedProblemItem = z.object({
  slug: z.string(),
  number: z.number().int(),
  title: z.string(),
  topic: Topic,
  level: Level,
  reason: z.string(),
  priority: z.enum(['high', 'medium', 'stretch']),
});
export type RecommendedProblemItem = z.infer<typeof RecommendedProblemItem>;

export const AnalyticsSummary = z.object({
  overview: z.object({
    totalProblems: z.number().int(),
    solvedProblems: z.number().int(),
    attemptedProblems: z.number().int(),
    totalSubmissions: z.number().int(),
    acceptedSubmissions: z.number().int(),
    accuracyRate: z.number().nullable(),
    avgScore: z.number().nullable(),
    firstTryRate: z.number().nullable(),
    totalExams: z.number().int(),
    avgExamScore: z.number().nullable(),
    readinessScore: z.number(),
    streak: z.number().int(),
    xp: z.number().int(),
    level: z.number().int(),
  }),
  byTopic: z.array(TopicAnalyticsItem),
  byLevel: z.array(LevelAnalyticsItem),
  strengths: z.array(TopicAnalyticsItem),
  weaknesses: z.array(TopicAnalyticsItem),
  topErrors: z.array(ErrorTagAnalyticsItem),
  activity14d: z.array(ActivityDayItem),
  examTrend: z.array(ExamHistoryItem.pick({
    id: true,
    title: true,
    submittedAt: true,
    totalScore: true,
    maxScore: true,
  }).extend({
    submittedAt: z.string().datetime({ offset: true }),
    totalScore: z.number(),
    maxScore: z.number().positive(),
  })),
  recommendations: z.array(RecommendedProblemItem),
});
export type AnalyticsSummary = z.infer<typeof AnalyticsSummary>;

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
