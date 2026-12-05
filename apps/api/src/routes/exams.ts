import crypto from 'node:crypto';
import { and, desc, eq, lte, sql } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import {
  EXAM_MAX_SCORE,
  EXAM_MODE_CONFIG,
  ExamHistoryItem,
  ExamSessionDetail,
  SaveExamDraftRequest,
  StartExamRequest,
  type ExamAnswerDraft,
  type ExamMode,
  type ExamQuestionResult,
  type ExamQuestionSummary,
  type Topic,
} from '@mlab/schemas';
import { checkLabel } from '@mlab/checks';
import { grade, type ProblemDef } from '../grading.js';
import { makeSystemErrorResult } from '../grading-pool.js';
import type { Database } from '../db/index.js';
import { examSessions, xpEvents, type ExamSessionRow } from '../db/schema.js';
import { AppError } from '../errors.js';
import { assertPasswordChanged, assertPremium, authenticateRequest } from '../auth/middleware.js';
import type { SlidingWindowLimiter } from '../rate-limit.js';
import type { ProblemStore } from './problems.js';

export interface ExamRoutesDeps {
  db: Database;
  store: ProblemStore;
  examStartLimiter?: SlidingWindowLimiter;
  examSubmitLimiter?: SlidingWindowLimiter;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy;
}

function selectExamProblems(pool: ProblemDef[], mode: ExamMode): ProblemDef[] {
  const { levelTargets } = EXAM_MODE_CONFIG[mode];
  const sourcePool = shuffle(pool);
  const picked: ProblemDef[] = [];
  const usedSlugs = new Set<string>();
  const usedTopics = new Set<Topic>();

  for (const targetLevel of levelTargets) {
    const available = sourcePool.filter((p) => !usedSlugs.has(p.slug));
    const matchingLevel = available.filter((p) => p.level === targetLevel);
    const candidates = matchingLevel.length ? matchingLevel : available;
    const chosen = candidates.find((p) => !usedTopics.has(p.topic)) ?? candidates[0];
    if (!chosen) break;
    picked.push(chosen);
    usedSlugs.add(chosen.slug);
    usedTopics.add(chosen.topic);
  }

  return picked;
}

function questionWeight(row: ExamSessionRow, index: number): number {
  const count = row.problemSlugs.length;
  if (count <= 0) return 0;
  const cents = Math.round(row.maxScore * 100);
  return (Math.floor(cents / count) + Number(index < cents % count)) / 100;
}

function toQuestionSummary(
  problem: ProblemDef,
  index: number,
  weight: number,
): ExamQuestionSummary {
  const usesInput =
    problem.checks.some((c) => c.kind === 'input') ||
    /\binput\s*\(/.test(problem.solution) ||
    /\binput\s*\(/.test(problem.starter);

  const totalWeight = problem.checks.reduce((sum, c) => sum + c.weight, 0);

  return {
    index,
    slug: problem.slug,
    number: problem.number,
    title: problem.title,
    topic: problem.topic,
    level: problem.level,
    weight,
    statementMd: problem.statementMd,
    expectedMd: problem.expectedMd,
    starter: problem.starter,
    functionFiles: Object.keys(problem.functionFiles),
    starterFiles: problem.functionFiles,
    usesInput,
    publicChecks: problem.checks.map((c) => {
      const raw = totalWeight > 0 && c.weight > 0 ? (c.weight / totalWeight) * 10 : 0;
      const maxScore = Math.round(raw * 4) / 4;
      return {
        id: c.id,
        kind: c.kind,
        label: checkLabel(c),
        maxScore,
      };
    }),
  };
}

function toExamDetail(row: ExamSessionRow, store: ProblemStore): z.infer<typeof ExamSessionDetail> {
  return {
    id: row.id,
    mode: row.mode,
    title: row.title,
    status: row.status,
    durationMinutes: row.durationMinutes,
    startedAt: row.startedAt.toISOString(),
    endsAt: row.endsAt.toISOString(),
    serverNow: new Date().toISOString(),
    submittedAt: row.submittedAt ? row.submittedAt.toISOString() : null,
    totalScore: row.totalScore,
    maxScore: row.maxScore,
    questions: row.problemSlugs.flatMap((slug, index) => {
      const problem = store.bySlug.get(slug);
      return problem ? [toQuestionSummary(problem, index, questionWeight(row, index))] : [];
    }),
    answers: row.answers,
    results: row.results,
  };
}

async function gradeExamAnswers(row: ExamSessionRow, store: ProblemStore) {
  const entries = row.problemSlugs
    .map((slug, index) => ({ slug, index, problem: store.bySlug.get(slug) }))
    .filter((entry): entry is { slug: string; index: number; problem: ProblemDef } =>
      Boolean(entry.problem),
    );

  return Promise.all(
    entries.map(async ({ slug, index, problem }): Promise<ExamQuestionResult> => {
      const weight = questionWeight(row, index);
      const ans = row.answers[slug] ?? { code: problem.starter, files: problem.functionFiles };
      const result = await grade(problem, ans.code, ans.files).catch(() =>
        makeSystemErrorResult('Không thể chấm tự động câu này.'),
      );

      return {
        slug,
        number: problem.number,
        title: problem.title,
        topic: problem.topic,
        level: problem.level,
        weight,
        rawScore: result.score,
        weightedScore: Number(((result.score / result.maxScore) * weight).toFixed(2)),
        verdict: result.verdict,
        message: result.message,
        checks: result.checks,
        errorTags: result.errorTags,
      };
    }),
  );
}

async function persistExamResult(
  db: Database,
  initial: ExamSessionRow,
  store: ProblemStore,
): Promise<ExamSessionRow> {
  let row = initial;

  while (row.status === 'in_progress') {
    const submittedAt = new Date(Math.min(Date.now(), row.endsAt.getTime()));
    const results = await gradeExamAnswers(row, store);
    const totalScore = Math.min(
      row.maxScore,
      Number(results.reduce((sum, result) => sum + result.weightedScore, 0).toFixed(2)),
    );
    const allSystemError =
      results.length > 0 && results.every((result) => result.verdict === 'system_error');
    const graded = await db.transaction(async (tx) => {
      const [updated] = await tx
        .update(examSessions)
        .set({ status: 'submitted', submittedAt, totalScore, results })
        .where(
          and(
            eq(examSessions.id, row.id),
            eq(examSessions.status, 'in_progress'),
            eq(examSessions.answers, row.answers),
          ),
        )
        .returning();
      if (!updated) return;

      const bonusXp =
        allSystemError || totalScore <= 0
          ? 0
          : totalScore >= 8
            ? 30
            : totalScore >= 5
              ? 20
              : 10;
      if (bonusXp > 0) {
        await tx.insert(xpEvents).values({
          id: crypto.randomUUID(),
          userId: row.userId,
          amount: bonusXp,
          reason: 'exam_complete',
          refType: 'exam',
          refId: row.id,
          createdAt: submittedAt,
        });
      }
      return updated;
    });
    if (graded) return graded;

    const [latest] = await db.select().from(examSessions).where(eq(examSessions.id, row.id));
    if (!latest) throw new AppError(404, 'EXAM_NOT_FOUND', 'Không tìm thấy phiên thi.');
    row = latest;
  }

  return row;
}

const activeGrading = new WeakMap<Database, Map<string, Promise<ExamSessionRow>>>();

function finalizeAndGradeExam(db: Database, row: ExamSessionRow, store: ProblemStore) {
  let jobs = activeGrading.get(db);
  if (!jobs) {
    jobs = new Map();
    activeGrading.set(db, jobs);
  }
  const grading = jobs.get(row.id);
  if (grading) return grading;
  const pending = persistExamResult(db, row, store).finally(() => jobs.delete(row.id));
  jobs.set(row.id, pending);
  return pending;
}

export async function listUserExams(db: Database, store: ProblemStore, userId: string, limit = 50) {
  const rows = await db
    .select()
    .from(examSessions)
    .where(eq(examSessions.userId, userId))
    .orderBy(desc(examSessions.startedAt))
    .limit(limit);
  const now = Date.now();
  return Promise.all(
    rows.map((row) =>
      row.status === 'in_progress' && row.endsAt.getTime() <= now
        ? finalizeAndGradeExam(db, row, store)
        : row,
    ),
  );
}

export async function registerExamRoutes(
  app: FastifyInstance,
  deps: ExamRoutesDeps,
): Promise<void> {
  const r = app.withTypeProvider<ZodTypeProvider>();
  const { db, store, examStartLimiter, examSubmitLimiter } = deps;

  let timer: ReturnType<typeof setInterval> | undefined;
  let sweep: Promise<void> | undefined;
  app.addHook('onReady', async () => {
    timer = setInterval(() => {
      if (sweep) return;
      sweep = (async () => {
        const due = await db
          .select()
          .from(examSessions)
          .where(and(eq(examSessions.status, 'in_progress'), lte(examSessions.endsAt, new Date())))
          .orderBy(examSessions.endsAt)
          .limit(10);
        for (const row of due) {
          await finalizeAndGradeExam(db, row, store);
        }
      })()
        .catch((error: unknown) => app.log.error(error, 'Không thể chấm các phiên thi đã hết giờ.'))
        .finally(() => {
          sweep = undefined;
        });
    }, 15_000);
    timer.unref();
  });
  app.addHook('preClose', async () => {
    clearInterval(timer);
    await sweep;
  });

  r.get(
    '/api/exams',
    {
      schema: {
        response: { 200: z.array(ExamHistoryItem) },
      },
    },
    async (request, reply) => {
      const { user } = await authenticateRequest(db, request, reply);
      assertPasswordChanged(request);
      assertPremium(request);

      const rows = await listUserExams(db, store, user.id);

      return rows.map((row) => ({
        id: row.id,
        mode: row.mode,
        title: row.title,
        status: row.status,
        durationMinutes: row.durationMinutes,
        startedAt: row.startedAt.toISOString(),
        endsAt: row.endsAt.toISOString(),
        submittedAt: row.submittedAt ? row.submittedAt.toISOString() : null,
        totalScore: row.totalScore,
        maxScore: row.maxScore,
        questionCount: row.problemSlugs.length,
      }));
    },
  );

  r.post(
    '/api/exams',
    {
      schema: {
        body: StartExamRequest,
        response: { 201: ExamSessionDetail },
      },
    },
    async (request, reply) => {
      const { user } = await authenticateRequest(db, request, reply);
      assertPasswordChanged(request);
      assertPremium(request);

      if (store.list.length === 0) {
        throw new AppError(400, 'NO_PROBLEMS', 'Ngân hàng bài tập hiện đang trống.');
      }

      const { mode, topics } = request.body;
      const config = EXAM_MODE_CONFIG[mode];
      const pool = topics?.length ? store.list.filter((p) => topics.includes(p.topic)) : store.list;
      if (topics?.length && pool.length < config.levelTargets.length) {
        throw new AppError(
          400,
          'INSUFFICIENT_EXAM_QUESTIONS',
          `Các chương đã chọn có ${pool.length} bài, trong khi đề cần ${config.levelTargets.length} câu. Hãy chọn thêm chương hoặc chọn đề ít câu hơn.`,
        );
      }

      if (examStartLimiter) {
        const limit = examStartLimiter.checkAndConsume(user.id);
        if (!limit.allowed) {
          reply.header('Retry-After', String(limit.retryAfterSec));
          throw new AppError(
            429,
            'RATE_LIMITED',
            `Bạn tạo đề thi quá nhanh. Thử lại sau ${limit.retryAfterSec} giây.`,
          );
        }
      }
      const chosen = selectExamProblems(pool, mode);

      const initialAnswers: Record<string, ExamAnswerDraft> = {};
      for (const p of chosen) {
        initialAnswers[p.slug] = {
          code: p.starter,
          files: { ...p.functionFiles },
        };
      }

      const now = new Date();
      const endsAt = new Date(now.getTime() + config.durationMinutes * 60 * 1000);
      const id = crypto.randomUUID();

      const [inserted] = await db
        .insert(examSessions)
        .values({
          id,
          userId: user.id,
          mode,
          title: config.title,
          problemSlugs: chosen.map((p) => p.slug),
          answers: initialAnswers,
          status: 'in_progress',
          durationMinutes: config.durationMinutes,
          startedAt: now,
          endsAt,
          submittedAt: null,
          totalScore: null,
          maxScore: EXAM_MAX_SCORE,
          results: null,
        })
        .returning();

      if (!inserted) {
        throw new AppError(500, 'INTERNAL_ERROR', 'Không thể khởi tạo phòng thi.');
      }

      return reply.status(201).send(toExamDetail(inserted, store));
    },
  );

  r.get(
    '/api/exams/:id',
    {
      schema: {
        params: z.object({ id: z.string().min(1) }),
        response: { 200: ExamSessionDetail },
      },
    },
    async (request, reply) => {
      const { user } = await authenticateRequest(db, request, reply);
      assertPasswordChanged(request);
      assertPremium(request);

      const [row] = await db
        .select()
        .from(examSessions)
        .where(eq(examSessions.id, request.params.id))
        .limit(1);

      if (!row || (row.userId !== user.id && user.role !== 'admin')) {
        throw new AppError(404, 'EXAM_NOT_FOUND', 'Không tìm thấy phiên thi.');
      }

      const finalRow =
        row.status === 'in_progress' && row.endsAt.getTime() <= Date.now()
          ? await finalizeAndGradeExam(db, row, store)
          : row;

      return toExamDetail(finalRow, store);
    },
  );

  r.put(
    '/api/exams/:id/draft',
    {
      schema: {
        params: z.object({ id: z.string().min(1) }),
        body: SaveExamDraftRequest,
        response: { 200: z.object({ ok: z.literal(true), savedAt: z.string() }) },
      },
    },
    async (request, reply) => {
      const { user } = await authenticateRequest(db, request, reply);
      assertPasswordChanged(request);
      assertPremium(request);

      const [row] = await db
        .select()
        .from(examSessions)
        .where(eq(examSessions.id, request.params.id))
        .limit(1);

      if (!row || row.userId !== user.id) {
        throw new AppError(404, 'EXAM_NOT_FOUND', 'Không tìm thấy phiên thi.');
      }
      if (row.status !== 'in_progress') {
        throw new AppError(400, 'EXAM_SUBMITTED', 'Bài thi đã được nộp, không thể chỉnh sửa.');
      }
      if (!row.problemSlugs.includes(request.body.slug)) {
        throw new AppError(400, 'INVALID_QUESTION', 'Câu hỏi không thuộc đề thi này.');
      }

      const answer = JSON.stringify({ code: request.body.code, files: request.body.files });
      const [saved] = await db
        .update(examSessions)
        .set({
          answers: sql`${examSessions.answers} || jsonb_build_object(${request.body.slug}::text, ${answer}::jsonb)`,
        })
        .where(
          and(
            eq(examSessions.id, row.id),
            eq(examSessions.status, 'in_progress'),
            sql`${examSessions.endsAt} > clock_timestamp()`,
          ),
        )
        .returning({ id: examSessions.id });

      if (!saved) {
        throw new AppError(
          409,
          'EXAM_CLOSED',
          'Phiên thi đã kết thúc. Bản nháp gần nhất đã được lưu sẽ được chấm.',
        );
      }

      return { ok: true as const, savedAt: new Date().toISOString() };
    },
  );

  r.post(
    '/api/exams/:id/submit',
    {
      schema: {
        params: z.object({ id: z.string().min(1) }),
        response: { 200: ExamSessionDetail },
      },
    },
    async (request, reply) => {
      const { user } = await authenticateRequest(db, request, reply);
      assertPasswordChanged(request);
      assertPremium(request);

      const [row] = await db
        .select()
        .from(examSessions)
        .where(eq(examSessions.id, request.params.id))
        .limit(1);

      if (!row || row.userId !== user.id) {
        throw new AppError(404, 'EXAM_NOT_FOUND', 'Không tìm thấy phiên thi.');
      }

      if (row.status === 'in_progress' && examSubmitLimiter) {
        const limit = examSubmitLimiter.checkAndConsume(user.id);
        if (!limit.allowed) {
          reply.header('Retry-After', String(limit.retryAfterSec));
          throw new AppError(
            429,
            'RATE_LIMITED',
            `Bạn nộp bài thi quá nhanh. Thử lại sau ${limit.retryAfterSec} giây.`,
          );
        }
      }

      const graded = await finalizeAndGradeExam(db, row, store);
      return toExamDetail(graded, store);
    },
  );
}
