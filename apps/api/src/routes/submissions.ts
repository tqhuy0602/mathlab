import crypto from 'node:crypto';
import { eq, and, desc, isNull, ne, or, sql } from 'drizzle-orm';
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
import { makeSystemErrorResult } from '../grading-pool.js';
import type { Database } from '../db/index.js';
import { hintUnlocks, problemProgress, submissions, xpEvents } from '../db/schema.js';
import { AppError } from '../errors.js';
import { assertPasswordChanged, authenticateRequest, isPremiumActive } from '../auth/middleware.js';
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

      const { slug, code, files } = request.body;
      const problem = store.bySlug.get(slug);
      if (!problem) {
        throw new AppError(404, 'PROBLEM_NOT_FOUND', 'Không tìm thấy bài tập.');
      }
      if (problem.premium && !isPremiumActive(user)) {
        throw new AppError(
          403,
          'PREMIUM_REQUIRED',
          'Bài tập nâng cao này dành riêng cho tài khoản MATLAB Lab Premium.',
        );
      }

      const limit = submissionLimiter.checkAndConsume(user.id);
      if (!limit.allowed) {
        reply.header('Retry-After', String(limit.retryAfterSec));
        throw new AppError(
          429,
          'RATE_LIMITED',
          `Bạn thao tác quá nhanh. Thử lại sau ${limit.retryAfterSec} giây.`,
        );
      }

      let result: GradeResult;
      try {
        result = await grade(problem, code, files);
      } catch {
        result = makeSystemErrorResult(
          'Đã xảy ra lỗi hệ thống khi chấm bài. Lượt nộp này không được tính.',
        );
      }

      const now = new Date();
      const submissionId = crypto.randomUUID();
      const isAccepted = result.verdict === 'accepted' && result.score === 10;

      const { xpAwarded } = await db.transaction(async (tx) => {
        const [existingProgress] = await tx
          .select()
          .from(problemProgress)
          .where(
            and(
              eq(problemProgress.userId, user.id),
              eq(problemProgress.problemSlug, slug),
            ),
          )
          .limit(1);

        const unlockRows = await tx
          .select()
          .from(hintUnlocks)
          .where(
            and(eq(hintUnlocks.userId, user.id), eq(hintUnlocks.problemSlug, slug)),
          );

        const hintsUsed = Math.max(unlockRows.length, existingProgress?.hintsUsed ?? 0);
        const solutionSeen = Boolean(existingProgress?.solutionSeen);
        const wasSolved = existingProgress?.solvedAt != null;

        let awarded = 0;

        if (result.verdict !== 'system_error') {
          await tx
            .insert(problemProgress)
            .values({
              userId: user.id,
              problemSlug: slug,
              bestScore: result.score,
              solvedAt: isAccepted ? now : null,
              attempts: 1,
              hintsUsed,
              solutionSeen: false,
              firstTryCorrect: isAccepted,
            })
            .onConflictDoUpdate({
              target: [problemProgress.userId, problemProgress.problemSlug],
              set: {
                bestScore: sql`GREATEST(COALESCE(${problemProgress.bestScore}, ${result.score}), ${result.score})`,
                solvedAt: isAccepted
                  ? sql`COALESCE(${problemProgress.solvedAt}, ${now})`
                  : problemProgress.solvedAt,
                attempts: sql`${problemProgress.attempts} + 1`,
                hintsUsed: sql`GREATEST(${problemProgress.hintsUsed}, ${hintsUsed})`,
                firstTryCorrect: sql`COALESCE(${problemProgress.firstTryCorrect}, ${isAccepted})`,
              },
            });

          if (!wasSolved && isAccepted) {
            const potentialXp = solveXp(problem.level, hintsUsed, solutionSeen);
            if (potentialXp > 0) {
              const insertedXp = await tx
                .insert(xpEvents)
                .values({
                  id: crypto.randomUUID(),
                  userId: user.id,
                  amount: potentialXp,
                  reason: 'solve',
                  refType: 'problem',
                  refId: slug,
                  createdAt: now,
                })
                .onConflictDoNothing()
                .returning({ id: xpEvents.id });

              if (insertedXp.length > 0) {
                awarded = potentialXp;
              }
            }
          }
        }

        await tx.insert(submissions).values({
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
          xpAwarded: awarded,
          engineVersion: result.engineVersion,
          durationMs: Math.round(result.durationMs),
          createdAt: now,
        });

        return { xpAwarded: awarded };
      });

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
        querystring: z.object({
          limit: z.coerce.number().int().min(1).max(100).default(50),
        }),
        response: { 200: z.array(SubmissionListItem) },
      },
    },
    async (request, reply) => {
      const { user } = await authenticateRequest(db, request, reply);
      assertPasswordChanged(request);

      const problem = store.bySlug.get(request.params.slug);
      if (!problem) {
        throw new AppError(404, 'PROBLEM_NOT_FOUND', 'Không tìm thấy bài tập.');
      }
      if (problem.premium && !isPremiumActive(user)) {
        throw new AppError(
          403,
          'PREMIUM_REQUIRED',
          'Bài tập nâng cao này dành riêng cho tài khoản MATLAB Lab Premium.',
        );
      }

      const rows = await db
        .select()
        .from(submissions)
        .where(
          and(
            eq(submissions.userId, user.id),
            eq(submissions.problemSlug, request.params.slug),
            or(isNull(submissions.verdict), ne(submissions.verdict, 'system_error')),
          ),
        )
        .orderBy(desc(submissions.createdAt))
        .limit(request.query.limit);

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
