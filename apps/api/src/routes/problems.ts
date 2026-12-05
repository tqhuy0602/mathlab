import { eq, and, sql } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import {
  FunctionFilesMap,
  HintPublic,
  MAX_CODE_LENGTH,
  ProblemDetail,
  ProblemListQuery,
  ProblemListResponse,
  type ProblemStatus,
  type ProblemSummary,
} from '@mlab/schemas';
import type { CheckSpec, ProblemDef } from '../grading.js';
import { checkLabel } from '@mlab/checks';
import type { Database } from '../db/index.js';
import { drafts, hintUnlocks, problemProgress } from '../db/schema.js';
import { AppError } from '../errors.js';
import { assertPasswordChanged, authenticateRequest, isPremiumActive } from '../auth/middleware.js';
import type { UserRow } from '../db/schema.js';

function assertProblemAccess(problem: ProblemDef, user: UserRow): void {
  if (problem.premium && !isPremiumActive(user)) {
    throw new AppError(
      403,
      'PREMIUM_REQUIRED',
      'Bài tập nâng cao này dành riêng cho tài khoản MATLAB Lab Premium.',
    );
  }
}

const HINT_TITLES: Record<1 | 2 | 3, string> = {
  1: 'Ý tưởng',
  2: 'Hàm nên dùng',
  3: 'Khung code',
};

function getHintBody(hints: [string, string, string], level: 1 | 2 | 3): string {
  if (level === 1) return hints[0];
  if (level === 2) return hints[1];
  return hints[2];
}

const DraftSchema = z.object({
  code: z.string().max(MAX_CODE_LENGTH, `Mã nguồn không được vượt quá ${MAX_CODE_LENGTH} ký tự`),
  files: FunctionFilesMap.default({}),
});

const SolutionUnlockResponse = z.object({
  solutionMd: z.string(),
  solutionSeen: z.literal(true),
});

export interface ProblemStore {
  list: ProblemDef[];
  bySlug: Map<string, ProblemDef>;
  indexBySlug: Map<string, number>;
}

export function createProblemStore(problems: ProblemDef[]): ProblemStore {
  const list = [...problems].sort((a, b) => a.number - b.number);
  const bySlug = new Map<string, ProblemDef>();
  const indexBySlug = new Map<string, number>();
  for (let i = 0; i < list.length; i++) {
    const p = list[i]!;
    bySlug.set(p.slug, p);
    indexBySlug.set(p.slug, i);
  }
  return { list, bySlug, indexBySlug };
}

function extractExcerpt(statementMd: string): string {
  const lines = statementMd
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#') && !l.startsWith('```'))
    .slice(0, 2);

  const plain = lines
    .join(' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\$([^$]+)\$/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

  return plain.length > 200 ? `${plain.slice(0, 197)}...` : plain;
}


function toPublicChecks(checks: CheckSpec[]): ProblemDetail['publicChecks'] {
  const totalWeight = checks.reduce((sum, c) => sum + c.weight, 0);
  return checks.map((c) => {
    const raw = totalWeight > 0 && c.weight > 0 ? (c.weight / totalWeight) * 10 : 0;
    const maxScore = Math.round(raw * 4) / 4;
    return {
      id: c.id,
      kind: c.kind,
      label: checkLabel(c),
      maxScore,
    };
  });
}

function usesInput(problem: ProblemDef): boolean {
  if (problem.checks.some((c) => c.kind === 'input')) return true;
  return /\binput\s*\(/.test(problem.solution) || /\binput\s*\(/.test(problem.starter);
}

function computeStatus(
  progress?: { solvedAt: Date | null; attempts: number },
): ProblemStatus {
  if (!progress) return 'todo';
  if (progress.solvedAt) return 'solved';
  if (progress.attempts > 0) return 'attempted';
  return 'todo';
}

async function getAcceptanceRates(db: Database): Promise<Map<string, number>> {
  const rows = await db
    .select({
      slug: problemProgress.problemSlug,
      total: sql<number>`COUNT(*)::int`,
      correct: sql<number>`SUM(CASE WHEN ${problemProgress.firstTryCorrect} = true THEN 1 ELSE 0 END)::int`,
    })
    .from(problemProgress)
    .where(sql`${problemProgress.firstTryCorrect} IS NOT NULL`)
    .groupBy(problemProgress.problemSlug);

  const map = new Map<string, number>();
  for (const row of rows) {
    const total = Number(row.total);
    if (total > 0) {
      const rate = Math.round((Number(row.correct) / total) * 1000) / 10;
      map.set(row.slug, rate);
    }
  }
  return map;
}

export interface ProblemRoutesDeps {
  db: Database;
  store: ProblemStore;
}

export async function registerProblemRoutes(
  app: FastifyInstance,
  deps: ProblemRoutesDeps,
): Promise<void> {
  const r = app.withTypeProvider<ZodTypeProvider>();
  const { db, store } = deps;

  r.get(
    '/api/problems',
    {
      schema: {
        querystring: ProblemListQuery,
        response: { 200: ProblemListResponse },
      },
    },
    async (request, reply) => {
      const { user } = await authenticateRequest(db, request, reply);
      assertPasswordChanged(request);

      const userProgressRows = await db
        .select()
        .from(problemProgress)
        .where(eq(problemProgress.userId, user.id));

      const progressMap = new Map(userProgressRows.map((p) => [p.problemSlug, p]));
      const acceptanceMap = await getAcceptanceRates(db);

      // Tính tiến độ tổng thể (không bị ảnh hưởng bởi bộ lọc)
      const byLevel: { 1: [number, number]; 2: [number, number]; 3: [number, number] } = {
        1: [0, 0],
        2: [0, 0],
        3: [0, 0],
      };
      let totalSolved = 0;

      const userHasPremium = isPremiumActive(user);
      const allSummaries: ProblemSummary[] = store.list.map((p) => {
        const prog = progressMap.get(p.slug);
        const status = computeStatus(prog);
        const isPro = Boolean(p.premium);
        const locked = isPro && !userHasPremium;
        byLevel[p.level][1] += 1;
        if (status === 'solved') {
          byLevel[p.level][0] += 1;
          totalSolved += 1;
        }
        return {
          slug: p.slug,
          number: p.number,
          title: p.title,
          topic: p.topic,
          level: p.level,
          source: p.source,
          tags: p.tags,
          acceptanceRate: acceptanceMap.get(p.slug) ?? null,
          status,
          excerpt: locked ? '' : extractExcerpt(p.statementMd),
          premium: isPro,
          locked,
        };
      });

      const { topic, level, status, source, q, sort } = request.query;
      let filtered = allSummaries;

      if (topic) {
        const topics = new Set(
          topic
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
        );
        if (topics.size > 0) {
          filtered = filtered.filter((item) => topics.has(item.topic));
        }
      }

      if (level !== undefined) {
        filtered = filtered.filter((item) => item.level === level);
      }

      if (status !== undefined) {
        filtered = filtered.filter((item) => item.status === status);
      }

      if (source) {
        const sLower = source.trim().toLowerCase();
        filtered = filtered.filter((item) => item.source.toLowerCase().includes(sLower));
      }

      if (q && q.trim().length > 0) {
        const qLower = q.trim().toLowerCase();
        filtered = filtered.filter((item) => {
          return (
            item.title.toLowerCase().includes(qLower) ||
            String(item.number) === qLower ||
            item.slug.toLowerCase().includes(qLower) ||
            item.source.toLowerCase().includes(qLower) ||
            item.tags.some((t) => t.toLowerCase().includes(qLower))
          );
        });
      }

      filtered = [...filtered].sort((a, b) => {
        switch (sort) {
          case 'title':
            return a.title.localeCompare(b.title, 'vi');
          case 'level':
            return a.level - b.level || a.number - b.number;
          case 'acceptance': {
            if (a.acceptanceRate === null && b.acceptanceRate === null) {
              return a.number - b.number;
            }
            if (a.acceptanceRate === null) return 1;
            if (b.acceptanceRate === null) return -1;
            return b.acceptanceRate - a.acceptanceRate || a.number - b.number;
          }
          case 'number':
          default:
            return a.number - b.number;
        }
      });

      return {
        items: filtered,
        total: filtered.length,
        progress: {
          solved: totalSolved,
          total: store.list.length,
          byLevel,
        },
      };
    },
  );

  r.get(
    '/api/problems/:slug',
    {
      schema: {
        params: z.object({ slug: z.string().min(1) }),
        response: { 200: ProblemDetail },
      },
    },
    async (request, reply) => {
      const { user } = await authenticateRequest(db, request, reply);
      assertPasswordChanged(request);

      const problem = store.bySlug.get(request.params.slug);
      if (!problem) {
        throw new AppError(404, 'PROBLEM_NOT_FOUND', 'Không tìm thấy bài tập.');
      }
      assertProblemAccess(problem, user);

      const [progRow] = await db
        .select()
        .from(problemProgress)
        .where(
          and(
            eq(problemProgress.userId, user.id),
            eq(problemProgress.problemSlug, problem.slug),
          ),
        )
        .limit(1);

      const unlockRows = await db
        .select()
        .from(hintUnlocks)
        .where(
          and(
            eq(hintUnlocks.userId, user.id),
            eq(hintUnlocks.problemSlug, problem.slug),
          ),
        );

      const unlockedSet = new Set(unlockRows.map((u) => u.level));
      const acceptanceMap = await getAcceptanceRates(db);

      const status = computeStatus(progRow);
      const solutionSeen = Boolean(progRow?.solutionSeen);
      const canSeeSolution = solutionSeen || status === 'solved';

      const idx = store.indexBySlug.get(problem.slug) ?? -1;
      const prevSlug = idx > 0 ? (store.list[idx - 1]?.slug ?? null) : null;
      const nextSlug =
        idx >= 0 && idx < store.list.length - 1 ? (store.list[idx + 1]?.slug ?? null) : null;

      const hints: Array<z.infer<typeof HintPublic>> = ([1, 2, 3] as const).map((lvl) => {
        const unlocked = unlockedSet.has(lvl);
        return {
          level: lvl,
          title: HINT_TITLES[lvl],
          unlocked,
          ...(unlocked ? { body: getHintBody(problem.hints, lvl) } : {}),
        };
      });

      return {
        slug: problem.slug,
        number: problem.number,
        title: problem.title,
        topic: problem.topic,
        level: problem.level,
        source: problem.source,
        tags: problem.tags,
        acceptanceRate: acceptanceMap.get(problem.slug) ?? null,
        status,
        excerpt: extractExcerpt(problem.statementMd),
        premium: Boolean(problem.premium),
        locked: false,
        statementMd: problem.statementMd,
        expectedMd: problem.expectedMd,
        starter: problem.starter,
        functionFiles: Object.keys(problem.functionFiles),
        starterFiles: { ...problem.functionFiles },
        usesInput: usesInput(problem),
        hints,
        publicChecks: toPublicChecks(problem.checks),
        solutionSeen,
        ...(canSeeSolution ? { solutionMd: problem.solutionMd } : {}),
        prevSlug,
        nextSlug,
        bestScore: progRow?.bestScore ?? null,
      };
    },
  );

  r.post(
    '/api/problems/:slug/hints/:level',
    {
      schema: {
        params: z.object({
          slug: z.string().min(1),
          level: z.coerce.number().int(),
        }),
        response: { 200: HintPublic },
      },
    },
    async (request, reply) => {
      const { user } = await authenticateRequest(db, request, reply);
      assertPasswordChanged(request);

      const { slug, level: rawLevel } = request.params;
      if (rawLevel !== 1 && rawLevel !== 2 && rawLevel !== 3) {
        throw new AppError(400, 'INVALID_HINT_LEVEL', 'Cấp độ gợi ý phải là 1, 2 hoặc 3.');
      }
      const level: 1 | 2 | 3 = rawLevel;

      const problem = store.bySlug.get(slug);
      if (!problem) {
        throw new AppError(404, 'PROBLEM_NOT_FOUND', 'Không tìm thấy bài tập.');
      }
      assertProblemAccess(problem, user);

      const existing = await db
        .select()
        .from(hintUnlocks)
        .where(
          and(eq(hintUnlocks.userId, user.id), eq(hintUnlocks.problemSlug, slug)),
        );
      const unlockedSet = new Set(existing.map((e) => e.level));

      if (level > 1 && !unlockedSet.has(level - 1)) {
        throw new AppError(
          400,
          'HINT_ORDER_REQUIRED',
          `Bạn cần mở gợi ý ${level - 1} trước khi mở gợi ý ${level}.`,
        );
      }

      if (!unlockedSet.has(level)) {
        await db
          .insert(hintUnlocks)
          .values({
            userId: user.id,
            problemSlug: slug,
            level,
            unlockedAt: new Date(),
          })
          .onConflictDoNothing();

        const newCount = unlockedSet.size + 1;
        await db
          .insert(problemProgress)
          .values({
            userId: user.id,
            problemSlug: slug,
            attempts: 0,
            hintsUsed: newCount,
            solutionSeen: false,
          })
          .onConflictDoUpdate({
            target: [problemProgress.userId, problemProgress.problemSlug],
            set: {
              hintsUsed: sql`GREATEST(${problemProgress.hintsUsed}, ${newCount})`,
            },
          });
      }

      return {
        level,
        title: HINT_TITLES[level],
        unlocked: true,
        body: getHintBody(problem.hints, level),
      };
    },
  );

  r.post(
    '/api/problems/:slug/solution',
    {
      schema: {
        params: z.object({ slug: z.string().min(1) }),
        response: { 200: SolutionUnlockResponse },
      },
    },
    async (request, reply) => {
      const { user } = await authenticateRequest(db, request, reply);
      assertPasswordChanged(request);

      const { slug } = request.params;
      const problem = store.bySlug.get(slug);
      if (!problem) {
        throw new AppError(404, 'PROBLEM_NOT_FOUND', 'Không tìm thấy bài tập.');
      }
      assertProblemAccess(problem, user);

      await db
        .insert(problemProgress)
        .values({
          userId: user.id,
          problemSlug: slug,
          attempts: 0,
          hintsUsed: 0,
          solutionSeen: true,
        })
        .onConflictDoUpdate({
          target: [problemProgress.userId, problemProgress.problemSlug],
          set: { solutionSeen: true },
        });

      return {
        solutionMd: problem.solutionMd,
        solutionSeen: true as const,
      };
    },
  );

  r.get(
    '/api/problems/:slug/draft',
    {
      schema: {
        params: z.object({ slug: z.string().min(1) }),
        response: { 200: DraftSchema },
      },
    },
    async (request, reply) => {
      const { user } = await authenticateRequest(db, request, reply);
      assertPasswordChanged(request);

      const { slug } = request.params;
      const problem = store.bySlug.get(slug);
      if (!problem) {
        throw new AppError(404, 'PROBLEM_NOT_FOUND', 'Không tìm thấy bài tập.');
      }
      assertProblemAccess(problem, user);

      const [row] = await db
        .select()
        .from(drafts)
        .where(and(eq(drafts.userId, user.id), eq(drafts.problemSlug, slug)))
        .limit(1);

      if (!row) {
        return {
          code: problem.starter,
          files: { ...problem.functionFiles },
        };
      }

      return {
        code: row.code,
        files: row.files,
      };
    },
  );

  r.put(
    '/api/problems/:slug/draft',
    {
      schema: {
        params: z.object({ slug: z.string().min(1) }),
        body: DraftSchema,
        response: { 200: DraftSchema },
      },
    },
    async (request, reply) => {
      const { user } = await authenticateRequest(db, request, reply);
      assertPasswordChanged(request);

      const { slug } = request.params;
      const problem = store.bySlug.get(slug);
      if (!problem) {
        throw new AppError(404, 'PROBLEM_NOT_FOUND', 'Không tìm thấy bài tập.');
      }
      assertProblemAccess(problem, user);

      const { code, files } = request.body;
      const now = new Date();
      await db
        .insert(drafts)
        .values({
          userId: user.id,
          problemSlug: slug,
          code,
          files,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [drafts.userId, drafts.problemSlug],
          set: { code, files, updatedAt: now },
        });

      return { code, files };
    },
  );
}
