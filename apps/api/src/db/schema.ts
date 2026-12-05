import { sql } from 'drizzle-orm';
import {
  pgTable,
  text,
  boolean,
  integer,
  doublePrecision,
  timestamp,
  jsonb,
  primaryKey,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import type {
  ExamAnswerDraft,
  ExamMode,
  ExamQuestionResult,
  GradeResult,
  PlanTier,
  PremiumBillingCycle,
  RequestReviewStatus,
  Role,
  Verdict,
} from '@mlab/schemas';

export const users = pgTable('users', {
  id: text('id').primaryKey(),
  username: text('username').notNull().unique(),
  displayName: text('display_name'),
  cohort: text('cohort'),
  role: text('role').$type<Role>().notNull().default('student'),
  passwordHash: text('password_hash').notNull(),
  mustChangePassword: boolean('must_change_password').notNull().default(false),
  tempPasswordExpiresAt: timestamp('temp_password_expires_at', { withTimezone: true }),
  status: text('status').$type<'active' | 'locked' | 'deleted'>().notNull().default('active'),
  expiresAt: timestamp('expires_at', { withTimezone: true }),
  failedLogins: integer('failed_logins').notNull().default(0),
  lockedUntil: timestamp('locked_until', { withTimezone: true }),
  createdBy: text('created_by'),
  lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
  examDate: text('exam_date'),
  plan: text('plan').$type<PlanTier>().notNull().default('free'),
  premiumUntil: timestamp('premium_until', { withTimezone: true }),
  premiumCycle: text('premium_cycle').$type<PremiumBillingCycle | null>(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const sessions = pgTable(
  'sessions',
  {
    id: text('id').primaryKey(),
    tokenHash: text('token_hash').notNull().unique(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    remember: boolean('remember').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    ip: text('ip'),
    userAgent: text('user_agent'),
  },
  (t) => [index('idx_sessions_user_id').on(t.userId)],
);

export const adminAuditLog = pgTable(
  'admin_audit_log',
  {
    id: text('id').primaryKey(),
    actorId: text('actor_id').references(() => users.id, { onDelete: 'set null' }),
    action: text('action').notNull(),
    targetUserId: text('target_user_id').references(() => users.id, { onDelete: 'set null' }),
    meta: jsonb('meta').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('idx_admin_audit_log_created_at').on(t.createdAt)],
);

export const problemProgress = pgTable(
  'problem_progress',
  {
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    problemSlug: text('problem_slug').notNull(),
    bestScore: doublePrecision('best_score'),
    solvedAt: timestamp('solved_at', { withTimezone: true }),
    attempts: integer('attempts').notNull().default(0),
    hintsUsed: integer('hints_used').notNull().default(0),
    solutionSeen: boolean('solution_seen').notNull().default(false),
    firstTryCorrect: boolean('first_try_correct'),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.problemSlug] }),
    index('idx_problem_progress_user_id').on(t.userId),
    index('idx_problem_progress_slug').on(t.problemSlug),
  ],
);

export const submissions = pgTable(
  'submissions',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    problemSlug: text('problem_slug').notNull(),
    code: text('code').notNull(),
    files: jsonb('files').$type<Record<string, string>>().notNull().default({}),
    status: text('status').$type<'queued' | 'running' | 'done'>().notNull().default('done'),
    verdict: text('verdict').$type<Verdict | null>(),
    score: doublePrecision('score'),
    maxScore: doublePrecision('max_score').notNull().default(10),
    result: jsonb('result').$type<GradeResult | null>(),
    errorTags: jsonb('error_tags').$type<string[]>().notNull().default([]),
    xpAwarded: integer('xp_awarded').notNull().default(0),
    engineVersion: text('engine_version'),
    durationMs: integer('duration_ms'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_submissions_user_created').on(t.userId, t.createdAt),
    index('idx_submissions_slug_verdict').on(t.problemSlug, t.verdict),
  ],
);

export const drafts = pgTable(
  'drafts',
  {
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    problemSlug: text('problem_slug').notNull(),
    code: text('code').notNull(),
    files: jsonb('files').$type<Record<string, string>>().notNull().default({}),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.problemSlug] })],
);

export const xpEvents = pgTable(
  'xp_events',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    amount: integer('amount').notNull(),
    reason: text('reason').notNull(),
    refType: text('ref_type'),
    refId: text('ref_id'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_xp_events_user_id').on(t.userId),
    uniqueIndex('uq_xp_events_solve')
      .on(t.userId, t.reason, t.refType, t.refId)
      .where(sql`${t.reason} = 'solve'`),
  ],
);

export const hintUnlocks = pgTable(
  'hint_unlocks',
  {
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    problemSlug: text('problem_slug').notNull(),
    level: integer('level').notNull(),
    unlockedAt: timestamp('unlocked_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.problemSlug, t.level] })],
);

export const examSessions = pgTable(
  'exam_sessions',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    mode: text('mode').$type<ExamMode>().notNull().default('standard'),
    title: text('title').notNull(),
    problemSlugs: jsonb('problem_slugs').$type<string[]>().notNull(),
    answers: jsonb('answers').$type<Record<string, ExamAnswerDraft>>().notNull().default({}),
    status: text('status').$type<'in_progress' | 'submitted'>().notNull().default('in_progress'),
    durationMinutes: integer('duration_minutes').notNull().default(60),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
    endsAt: timestamp('ends_at', { withTimezone: true }).notNull(),
    submittedAt: timestamp('submitted_at', { withTimezone: true }),
    totalScore: doublePrecision('total_score'),
    maxScore: doublePrecision('max_score').notNull().default(10),
    results: jsonb('results').$type<ExamQuestionResult[] | null>(),
  },
  (t) => [
    index('idx_exam_sessions_user_started').on(t.userId, t.startedAt),
    index('idx_exam_sessions_pending_deadline').on(t.endsAt).where(sql`${t.status} = 'in_progress'`),
  ],
);

export const registrationRequests = pgTable(
  'registration_requests',
  {
    id: text('id').primaryKey(),
    referenceCode: text('reference_code').notNull().unique(),
    claimCodeHash: text('claim_code_hash').notNull(),
    username: text('username').notNull(),
    fullName: text('full_name').notNull(),
    school: text('school').notNull(),
    transferNote: text('transfer_note'),
    paymentConfirmed: boolean('payment_confirmed').notNull().default(true),
    paymentConfirmedAt: timestamp('payment_confirmed_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    status: text('status').$type<RequestReviewStatus>().notNull().default('pending'),
    issuedPassword: text('issued_password'),
    passwordClaimed: boolean('password_claimed').notNull().default(false),
    createdUserId: text('created_user_id').references(() => users.id, { onDelete: 'set null' }),
    reviewedBy: text('reviewed_by').references(() => users.id, { onDelete: 'set null' }),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    rejectReason: text('reject_reason'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_registration_requests_status_created').on(t.status, t.createdAt),
    index('idx_registration_requests_username').on(t.username),
  ],
);

export const passwordResetRequests = pgTable(
  'password_reset_requests',
  {
    id: text('id').primaryKey(),
    referenceCode: text('reference_code').notNull().unique(),
    claimCodeHash: text('claim_code_hash').notNull(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    username: text('username').notNull(),
    fullName: text('full_name'),
    note: text('note'),
    status: text('status').$type<RequestReviewStatus>().notNull().default('pending'),
    issuedPassword: text('issued_password'),
    passwordClaimed: boolean('password_claimed').notNull().default(false),
    reviewedBy: text('reviewed_by').references(() => users.id, { onDelete: 'set null' }),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    rejectReason: text('reject_reason'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_password_reset_requests_status_created').on(t.status, t.createdAt),
    index('idx_password_reset_requests_username').on(t.username),
  ],
);

export const premiumRequests = pgTable(
  'premium_requests',
  {
    id: text('id').primaryKey(),
    referenceCode: text('reference_code').notNull().unique(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    username: text('username').notNull(),
    amountVnd: integer('amount_vnd').notNull().default(50000),
    durationMonths: integer('duration_months').notNull().default(1),
    transferNote: text('transfer_note'),
    paymentConfirmed: boolean('payment_confirmed').notNull().default(true),
    paymentConfirmedAt: timestamp('payment_confirmed_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    status: text('status').$type<RequestReviewStatus>().notNull().default('pending'),
    reviewedBy: text('reviewed_by').references(() => users.id, { onDelete: 'set null' }),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    rejectReason: text('reject_reason'),
    activatedUntil: timestamp('activated_until', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_premium_requests_status_created').on(t.status, t.createdAt),
    index('idx_premium_requests_user_created').on(t.userId, t.createdAt),
  ],
);

export type UserRow = typeof users.$inferSelect;
export type SessionRow = typeof sessions.$inferSelect;
export type ProblemProgressRow = typeof problemProgress.$inferSelect;
export type SubmissionRow = typeof submissions.$inferSelect;
export type ExamSessionRow = typeof examSessions.$inferSelect;
export type RegistrationRequestRow = typeof registrationRequests.$inferSelect;
export type PasswordResetRequestRow = typeof passwordResetRequests.$inferSelect;
export type PremiumRequestRow = typeof premiumRequests.$inferSelect;
