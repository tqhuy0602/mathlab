import { AnalyticsSummary, ExamHistoryItem } from '@mlab/schemas';
import type {
  AdminPasswordResetRequest,
  AdminPremiumRequest,
  AdminRegistrationRequest,
  AiTutorRequest,
  AiTutorResponse,
  ApiError,
  CreatePremiumOrderRequest,
  ExamSessionDetail,
  ForgotPasswordRequest,
  ForgotPasswordResponse,
  ForgotPasswordStatusResponse,
  Me,
  PlanTier,
  PremiumBillingCycle,
  PremiumOrderSummary,
  PremiumStatusResponse,
  ProblemDetail,
  ProblemListQuery,
  ProblemListResponse,
  RegisterRequest,
  RegisterResponse,
  RegistrationStatusResponse,
  RequestReviewStatus,
  RequestStatusLookup,
  Role,
  SaveExamDraftRequest,
  StartExamRequest,
  Submission,
  SubmitRequest,
  Verdict,
} from '@mlab/schemas';

const AnalyticsApiResponse = AnalyticsSummary.partial({ examTrend: true });

export interface LoginRequestData {
  username: string;
  password: string;
  remember?: boolean;
}

export interface LoginResponseData {
  mustChangePassword: boolean;
  user: Me;
}

export interface HintPublicData {
  level: 1 | 2 | 3;
  title: string;
  unlocked: boolean;
  body?: string;
}

export interface SubmissionListItemData {
  id: string;
  status: 'queued' | 'running' | 'done';
  createdAt: string;
  verdict: Verdict | null;
  score: number | null;
}

export interface SessionInfoData {
  id: string;
  createdAt: string;
  lastSeenAt: string;
  ip: string | null;
  userAgent: string | null;
  current: boolean;
}

export interface AdminUserData {
  id: string;
  username: string;
  displayName: string | null;
  cohort: string | null;
  role: Role;
  status: 'active' | 'locked' | 'deleted';
  lastLoginAt: string | null;
  expiresAt: string | null;
  mustChangePassword: boolean;
  plan: PlanTier;
  premiumUntil: string | null;
}

export interface CreateUserRequestData {
  username: string;
  displayName?: string;
  cohort?: string;
  role?: Role;
  expiresAt?: string;
}

export interface CreateUserResponseData {
  user: AdminUserData;
  tempPassword: string;
}

export interface ImportPreviewRowData {
  line: number;
  username: string;
  displayName: string | null;
  cohort: string | null;
  role: Role;
  error: string | null;
}

export interface DraftData {
  code: string;
  files: Record<string, string>;
}

export interface AuditLogEntryData {
  id: string;
  actorId: string | null;
  actorUsername: string | null;
  action: string;
  targetUserId: string | null;
  targetUsername: string | null;
  meta: Record<string, unknown>;
  createdAt: string;
}

export interface PatchAdminUserData {
  displayName?: string | null;
  cohort?: string | null;
  role?: Role;
  status?: 'active' | 'locked';
  expiresAt?: string | null;
  plan?: PlanTier;
  premiumUntil?: string | null;
}

export interface AdminUsersFilter {
  q?: string;
  cohort?: string;
  role?: Role;
  status?: 'active' | 'locked' | 'deleted';
}

export class ApiClientError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
  }
}

async function parseError(res: Response): Promise<ApiClientError> {
  try {
    const data = (await res.json()) as Partial<ApiError>;
    if (data.error?.code && data.error?.message) {
      return new ApiClientError(res.status, data.error.code, data.error.message);
    }
  } catch {
    // non-json error response
  }
  return new ApiClientError(
    res.status,
    `HTTP_${res.status}`,
    res.status >= 500
      ? 'Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.'
      : 'Yêu cầu không thành công.',
  );
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  rawBody?: string;
  contentType?: string;
  responseType?: 'json' | 'text';
  signal?: AbortSignal;
}

export const sessionEvents = new EventTarget();

async function request<T>(url: string, opts: RequestOptions = {}): Promise<T> {
  const method = opts.method ?? 'GET';
  const headers: Record<string, string> = {};

  if (method !== 'GET') {
    headers['X-Requested-With'] = 'mlab';
  }

  let body: BodyInit | undefined;
  if (opts.rawBody !== undefined) {
    headers['Content-Type'] = opts.contentType ?? 'text/plain; charset=utf-8';
    body = opts.rawBody;
  } else if (opts.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(opts.body);
  }

  const res = await fetch(url, {
    method,
    headers,
    body,
    credentials: 'include',
    signal: opts.signal,
  });

  if (!res.ok) {
    const error = await parseError(res);
    if (url !== '/api/me' && (error.code === 'UNAUTHORIZED' || error.code === 'MUST_CHANGE_PASSWORD')) {
      sessionEvents.dispatchEvent(new Event('session-changed'));
    }
    throw error;
  }

  if (opts.responseType === 'text') {
    return (await res.text()) as T;
  }

  return (await res.json()) as T;
}

function buildQuery(params: Record<string, string | number | undefined | null>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      sp.set(k, String(v));
    }
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

export const api = {
  // Auth & Me
  getMe: (signal?: AbortSignal) => request<Me>('/api/me', { signal }),

  patchMe: (body: { displayName?: string | null; examDate?: string | null }) =>
    request<Me>('/api/me', { method: 'PATCH', body }),

  login: (body: LoginRequestData) =>
    request<LoginResponseData>('/api/auth/login', { method: 'POST', body }),

  register: (body: RegisterRequest) =>
    request<RegisterResponse>('/api/auth/register', { method: 'POST', body }),

  checkRegisterStatus: (body: RequestStatusLookup) =>
    request<RegistrationStatusResponse>('/api/auth/register/status', { method: 'POST', body }),

  forgotPassword: (body: ForgotPasswordRequest) =>
    request<ForgotPasswordResponse>('/api/auth/forgot-password', { method: 'POST', body }),

  checkForgotPasswordStatus: (body: RequestStatusLookup) =>
    request<ForgotPasswordStatusResponse>('/api/auth/forgot-password/status', {
      method: 'POST',
      body,
    }),

  logout: () => request<{ ok: true }>('/api/auth/logout', { method: 'POST' }),

  changePassword: (body: { oldPassword: string; newPassword: string }) =>
    request<{ ok: true }>('/api/auth/change-password', { method: 'POST', body }),

  getSessions: () => request<SessionInfoData[]>('/api/auth/sessions'),

  revokeSession: (id: string) =>
    request<{ ok: true }>(`/api/auth/sessions/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  // Problems
  listProblems: (query: Partial<ProblemListQuery> = {}) =>
    request<ProblemListResponse>(
      `/api/problems${buildQuery({
        topic: query.topic,
        level: query.level,
        status: query.status,
        source: query.source,
        q: query.q,
        sort: query.sort,
      })}`,
    ),

  getProblem: (slug: string) =>
    request<ProblemDetail>(`/api/problems/${encodeURIComponent(slug)}`),

  unlockHint: (slug: string, level: 1 | 2 | 3) =>
    request<HintPublicData>(
      `/api/problems/${encodeURIComponent(slug)}/hints/${level}`,
      { method: 'POST' },
    ),

  unlockSolution: (slug: string) =>
    request<{ solutionMd: string; solutionSeen: true }>(
      `/api/problems/${encodeURIComponent(slug)}/solution`,
      { method: 'POST' },
    ),

  getDraft: (slug: string) =>
    request<DraftData>(`/api/problems/${encodeURIComponent(slug)}/draft`),

  saveDraft: (slug: string, body: DraftData) =>
    request<DraftData>(`/api/problems/${encodeURIComponent(slug)}/draft`, {
      method: 'PUT',
      body,
    }),

  // Submissions
  submit: (body: SubmitRequest) =>
    request<Submission>('/api/submissions', { method: 'POST', body }),

  getSubmission: (id: string) =>
    request<Submission>(`/api/submissions/${encodeURIComponent(id)}`),

  listProblemSubmissions: (slug: string) =>
    request<SubmissionListItemData[]>(
      `/api/problems/${encodeURIComponent(slug)}/submissions`,
    ),

  // Admin
  adminListUsers: (filter: AdminUsersFilter = {}) =>
    request<AdminUserData[]>(
      `/api/admin/users${buildQuery({
        q: filter.q,
        cohort: filter.cohort,
        role: filter.role,
        status: filter.status,
      })}`,
    ),

  adminCreateUser: (body: CreateUserRequestData) =>
    request<CreateUserResponseData>('/api/admin/users', { method: 'POST', body }),

  adminImportPreview: (csv: string) =>
    request<ImportPreviewRowData[]>('/api/admin/users/import', {
      method: 'POST',
      rawBody: csv,
      contentType: 'text/csv; charset=utf-8',
    }),

  adminImportCommit: (csv: string) =>
    request<string>('/api/admin/users/import/commit', {
      method: 'POST',
      rawBody: csv,
      contentType: 'text/csv; charset=utf-8',
      responseType: 'text',
    }),

  adminUpdateUser: (id: string, body: PatchAdminUserData) =>
    request<AdminUserData>(`/api/admin/users/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body,
    }),

  adminResetPassword: (id: string) =>
    request<CreateUserResponseData>(
      `/api/admin/users/${encodeURIComponent(id)}/reset-password`,
      { method: 'POST' },
    ),

  adminRevokeSessions: (id: string) =>
    request<{ ok: true; revokedCount: number }>(
      `/api/admin/users/${encodeURIComponent(id)}/revoke-sessions`,
      { method: 'POST' },
    ),

  adminDeleteUser: (id: string) =>
    request<{ ok: true }>(`/api/admin/users/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  adminAuditLog: (limit = 100) =>
    request<AuditLogEntryData[]>(`/api/admin/audit-log${buildQuery({ limit })}`),

  adminListRegistrations: (status?: RequestReviewStatus) =>
    request<AdminRegistrationRequest[]>(`/api/admin/registrations${buildQuery({ status })}`),

  adminApproveRegistration: (id: string) =>
    request<CreateUserResponseData>(
      `/api/admin/registrations/${encodeURIComponent(id)}/approve`,
      { method: 'POST' },
    ),

  adminRejectRegistration: (id: string, reason?: string) =>
    request<{ ok: true }>(`/api/admin/registrations/${encodeURIComponent(id)}/reject`, {
      method: 'POST',
      body: { reason },
    }),

  adminListPasswordResets: (status?: RequestReviewStatus) =>
    request<AdminPasswordResetRequest[]>(`/api/admin/password-resets${buildQuery({ status })}`),

  adminApprovePasswordReset: (id: string) =>
    request<CreateUserResponseData>(
      `/api/admin/password-resets/${encodeURIComponent(id)}/approve`,
      { method: 'POST' },
    ),

  adminRejectPasswordReset: (id: string, reason?: string) =>
    request<{ ok: true }>(`/api/admin/password-resets/${encodeURIComponent(id)}/reject`, {
      method: 'POST',
      body: { reason },
    }),

  adminListPremiumRequests: (status?: RequestReviewStatus) =>
    request<AdminPremiumRequest[]>(`/api/admin/premium-requests${buildQuery({ status })}`),

  adminApprovePremiumRequest: (id: string) =>
    request<{ user: AdminUserData; premiumUntil: string }>(
      `/api/admin/premium-requests/${encodeURIComponent(id)}/approve`,
      { method: 'POST' },
    ),

  adminRejectPremiumRequest: (id: string, reason?: string) =>
    request<{ ok: true }>(`/api/admin/premium-requests/${encodeURIComponent(id)}/reject`, {
      method: 'POST',
      body: { reason },
    }),

  // Premium
  getPremiumStatus: () => request<PremiumStatusResponse>('/api/premium/status'),

  listPremiumRequests: () => request<PremiumOrderSummary[]>('/api/premium/requests'),

  createPremiumRequest: (body: CreatePremiumOrderRequest) =>
    request<PremiumOrderSummary>('/api/premium/requests', { method: 'POST', body }),

  subscribePremium: (cycle: PremiumBillingCycle) =>
    request<Me>('/api/premium/subscribe', { method: 'POST', body: { cycle } }),

  cancelPremium: () => request<Me>('/api/premium/cancel', { method: 'POST' }),

  // AI Tutor
  askAiTutor: (body: AiTutorRequest, signal?: AbortSignal) =>
    request<AiTutorResponse>('/api/ai-tutor', { method: 'POST', body, signal }),

  // Exam Simulation
  listExams: () => request<ExamHistoryItem[]>('/api/exams'),

  startExam: (body: StartExamRequest) =>
    request<ExamSessionDetail>('/api/exams', { method: 'POST', body }),

  getExam: (id: string) => request<ExamSessionDetail>(`/api/exams/${encodeURIComponent(id)}`),

  saveExamDraft: (id: string, body: SaveExamDraftRequest) =>
    request<{ ok: true; savedAt: string }>(`/api/exams/${encodeURIComponent(id)}/draft`, {
      method: 'PUT',
      body,
    }),

  submitExam: (id: string) =>
    request<ExamSessionDetail>(`/api/exams/${encodeURIComponent(id)}/submit`, {
      method: 'POST',
    }),

  // Advanced Learning Analytics
  getAnalytics: async (): Promise<AnalyticsSummary> => {
    const response = AnalyticsApiResponse.safeParse(await request<unknown>('/api/analytics'));
    if (!response.success) {
      throw new ApiClientError(
        502,
        'INVALID_ANALYTICS_RESPONSE',
        'Máy chủ trả về dữ liệu phân tích không hợp lệ. Hãy thử tải lại.',
      );
    }

    const summary = response.data;
    if (summary.examTrend) return { ...summary, examTrend: summary.examTrend };

    // Older API instances provide exam scores through the history endpoint.
    let examTrend: AnalyticsSummary['examTrend'] = [];
    if (summary.overview.totalExams > 0) {
      try {
        const history = ExamHistoryItem.array().parse(await request<unknown>('/api/exams'));
        examTrend = history
          .flatMap(({ id, title, status, submittedAt, totalScore, maxScore }) =>
            status === 'submitted' && submittedAt && Number.isFinite(Date.parse(submittedAt)) &&
            totalScore !== null && maxScore > 0
              ? [{ id, title, submittedAt, totalScore, maxScore }]
              : [],
          )
          .sort((a, b) => Date.parse(a.submittedAt) - Date.parse(b.submittedAt))
          .slice(-10);
      } catch {
        // Keep the rest of the report available if legacy exam history fails.
      }
    }
    return { ...summary, examTrend };
  },
};
