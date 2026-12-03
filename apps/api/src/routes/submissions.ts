import crypto from 'node:crypto';
import { eq, and, desc } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import {
  Submission,
  SubmissionListItem,
  SubmitRequest,
  solveXp,
  type GradeResult,
} from '@mlab/schemas';
import { grade } from '../grading.js';
import type { Database } from '../db/index.js';
import { hintUnlocks, problemProgress, submissions, xpEvents } from '../db/schema.js';
import { AppError } from '../errors.js';
import { assertPasswordChanged, authenticateRequest } from '../auth/middleware.js';
import type { ProblemStore } from './problems.js';
import type { SlidingWindowLimiter } from '../rate-limit.js';

export interface SubmissionRoutesDeps {
  db: Database;
  store: ProblemStore;
  submissionLimiter: SlidingWindowLimiter;
}

export async function registerSubmissionRoutes(
  app: FastifyInstance,
  deps: SubmissionRoutesDeps,
): Promise<void> {
  const r = app.withTypeProvider<ZodTypeProvider>();
  const { db, store, submissionLimiter } = deps;

  r.post(
    '/api/submissions',
    {
      schema: {
        body: SubmitRequest,
        response: { 201: Submission },
      },
    },
    async (request, reply) => {
      const { user } = await authenticateRequest(db, request, reply);
      assertPasswordChanged(request);

      const limit = submissionLimiter.checkAndConsume(user.id);
      if (!limit.allowed) {
        reply.header('Retry-After', String(limit.retryAfterSec));
        throw new AppError(
          429,
          'RATE_LIMITED',
          'Bạn nộp bài quá nhanh. Giới hạn tối đa 10 lần mỗi phút.',
        );
      }

      const { slug, code, files } = request.body;
      const problem = store.bySlug.get(slug);
      if (!problem) {
        throw new AppError(404, 'PROBLEM_NOT_FOUND', 'Không tìm thấy bài tập.');
      }

      let result: GradeResult;
      try {
        result = grade(problem, code, files);
      } catch {
        result = {
          verdict: 'system_error',
          score: 0,
          maxScore: 10,
          checks: [],
          message: 'Đã xảy ra lỗi hệ thống khi chấm bài. Lượt nộp này không được tính.',
          errorTags: [],
          output: '',
          engineVersion: 'unknown',
          durationMs: 0,
        };
      }

      const now = new Date();
      const submissionId = crypto.randomUUID();

      const [existingProgress] = await db
        .select()
        .from(problemProgress)
        .where(
          and(
            eq(problemProgress.userId, user.id),
            eq(problemProgress.problemSlug, slug),
          ),
        )
        .limit(1);

      const unlockRows = await db
        .select()
        .from(hintUnlocks)
        .where(
          and(eq(hintUnlocks.userId, user.id), eq(hintUnlocks.problemSlug, slug)),
        );

      const hintsUsed = Math.max(unlockRows.length, existingProgress?.hintsUsed ?? 0);
      const solutionSeen = Boolean(existingProgress?.solutionSeen);
      const wasSolved = existingProgress?.solvedAt != null;
      const isAccepted = result.verdict === 'accepted' && result.score === 10;

      const xpAwarded =
        !wasSolved && isAccepted
          ? solveXp(problem.level, hintsUsed, solutionSeen)
          : 0;

      await db.insert(submissions).values({
        id: submissionId,
        userId: user.id,
        problemSlug: slug,
        code,
        files,
        status: 'done',
        verdict: result.verdict,
        score: result.score,
        maxScore: result.maxScore,
        result,
        errorTags: result.errorTags,
        xpAwarded,
        engineVersion: result.engineVersion,
        durationMs: Math.round(result.durationMs),
        createdAt: now,
      });

      if (result.verdict !== 'system_error') {
        if (!existingProgress) {
          await db.insert(problemProgress).values({
            userId: user.id,
            problemSlug: slug,
            bestScore: result.score,
            solvedAt: isAccepted ? now : null,
            attempts: 1,
            hintsUsed,
            solutionSeen: false,
            firstTryCorrect: isAccepted,
          });
        } else {
          const nextBest =
            existingProgress.bestScore === null
              ? result.score
              : Math.max(existingProgress.bestScore, result.score);
          const nextFirstTry =
            existingProgress.firstTryCorrect !== null
              ? existingProgress.firstTryCorrect
              : isAccepted;

          await db
            .update(problemProgress)
            .set({
              bestScore: nextBest,
              solvedAt: existingProgress.solvedAt ?? (isAccepted ? now : null),
              attempts: existingProgress.attempts + 1,
              hintsUsed,
              firstTryCorrect: nextFirstTry,
            })
            .where(
              and(
                eq(problemProgress.userId, user.id),
                eq(problemProgress.problemSlug, slug),
              ),
            );
        }

        if (xpAwarded > 0) {
          await db.insert(xpEvents).values({
            id: crypto.randomUUID(),
            userId: user.id,
            amount: xpAwarded,
            reason: 'solve',
            refType: 'problem',
            refId: slug,
            createdAt: now,
          });
        }
      }

      return reply.status(201).send({
        id: submissionId,
        slug,
        code,
        files,
        status: 'done' as const,
        result,
        xpAwarded,
        createdAt: now.toISOString(),
      });
    },
  );

  r.get(
    '/api/submissions/:id',
    {
      schema: {
        params: z.object({ id: z.string().min(1) }),
        response: { 200: Submission },
      },
    },
    async (request, reply) => {
      const { user } = await authenticateRequest(db, request, reply);
      assertPasswordChanged(request);

      const [row] = await db
        .select()
        .from(submissions)
        .where(eq(submissions.id, request.params.id))
        .limit(1);

      if (
        !row ||
        (row.userId !== user.id && user.role !== 'admin' && user.role !== 'ta')
      ) {
        throw new AppError(404, 'SUBMISSION_NOT_FOUND', 'Không tìm thấy bài nộp.');
      }

      return {
        id: row.id,
        slug: row.problemSlug,
        code: row.code,
        files: row.files,
        status: row.status,
        result: row.result,
        xpAwarded: row.xpAwarded,
        createdAt: row.createdAt.toISOString(),
      };
    },
  );

  r.get(
    '/api/problems/:slug/submissions',
    {
      schema: {
        params: z.object({ slug: z.string().min(1) }),
        response: { 200: z.array(SubmissionListItem) },
      },
    },
    async (request, reply) => {
      const { user } = await authenticateRequest(db, request, reply);
      assertPasswordChanged(request);

      if (!store.bySlug.has(request.params.slug)) {
        throw new AppError(404, 'PROBLEM_NOT_FOUND', 'Không tìm thấy bài tập.');
      }

      const rows = await db
        .select()
        .from(submissions)
        .where(
          and(
            eq(submissions.userId, user.id),
            eq(submissions.problemSlug, request.params.slug),
          ),
        )
        .orderBy(desc(submissions.createdAt));

      return rows.map((row) => ({
        id: row.id,
        status: row.status,
        createdAt: row.createdAt.toISOString(),
        verdict: row.verdict,
        score: row.score,
      }));
    },
  );
}
