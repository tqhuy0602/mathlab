import { eq, and, desc } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import {
  ChangePasswordRequest,
  LoginRequest,
  Me,
  SessionInfo,
} from '@mlab/schemas';
import type { Database } from '../db/index.js';
import { sessions, users } from '../db/schema.js';
import { AppError } from '../errors.js';
import { hashPassword, verifyPassword } from '../auth/password.js';
import {
  clearSessionCookie,
  createSession,
  revokeOtherSessions,
  setSessionCookie,
} from '../auth/session.js';
import { buildMe } from '../auth/me.js';
import { authenticateRequest } from '../auth/middleware.js';
import type { SlidingWindowLimiter } from '../rate-limit.js';

const MAX_FAILED_LOGINS = 5;
const ACCOUNT_LOCK_MS = 15 * 60 * 1000; // 15 phút

const LoginResponseSchema = z.object({
  mustChangePassword: z.boolean(),
  user: Me,
});

const OkResponseSchema = z.object({ ok: z.literal(true) });

const PatchMeRequest = z.object({
  displayName: z.string().trim().max(100).nullable().optional(),
  examDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày thi phải theo định dạng YYYY-MM-DD')
    .nullable()
    .optional(),
});

export interface AuthRoutesDeps {
  db: Database;
  loginIpLimiter: SlidingWindowLimiter;
}

export async function registerAuthRoutes(
  app: FastifyInstance,
  deps: AuthRoutesDeps,
): Promise<void> {
  const r = app.withTypeProvider<ZodTypeProvider>();
  const { db, loginIpLimiter } = deps;

  r.post(
    '/api/auth/login',
    {
      schema: {
        body: LoginRequest,
        response: { 200: LoginResponseSchema },
      },
    },
    async (request, reply) => {
      const ip = request.ip ?? 'unknown';
      const limit = loginIpLimiter.checkAndConsume(ip);
      if (!limit.allowed) {
        reply.header('Retry-After', String(limit.retryAfterSec));
        throw new AppError(
          429,
          'RATE_LIMITED',
          'Quá nhiều lần đăng nhập từ địa chỉ này. Vui lòng thử lại sau 15 phút.',
        );
      }

      const normalizedUsername = request.body.username.trim().toLowerCase();
      const found = await db
        .select()
        .from(users)
        .where(eq(users.username, normalizedUsername))
        .limit(1);

      const user = found[0];
      if (!user) {
        throw new AppError(
          401,
          'INVALID_CREDENTIALS',
          'Tên đăng nhập hoặc mật khẩu không đúng.',
        );
      }

      const now = new Date();

      if (user.status === 'locked' || user.status === 'deleted') {
        throw new AppError(
          403,
          'ACCOUNT_LOCKED',
          'Tài khoản đã bị khóa. Liên hệ quản trị viên.',
        );
      }

      if (user.expiresAt && user.expiresAt <= now) {
        throw new AppError(
          403,
          'ACCOUNT_EXPIRED',
          'Tài khoản đã hết hạn. Liên hệ quản trị viên.',
        );
      }

      if (user.lockedUntil && user.lockedUntil > now) {
        const mins = Math.max(1, Math.ceil((user.lockedUntil.getTime() - now.getTime()) / 60000));
        throw new AppError(
          429,
          'ACCOUNT_TEMP_LOCKED',
          `Tài khoản bị khóa tạm do nhập sai nhiều lần. Vui lòng thử lại sau ${mins} phút.`,
        );
      }

      const passwordValid = await verifyPassword(user.passwordHash, request.body.password);
      if (!passwordValid) {
        const nextFailed = user.failedLogins + 1;
        if (nextFailed >= MAX_FAILED_LOGINS) {
          const lockedUntil = new Date(now.getTime() + ACCOUNT_LOCK_MS);
          await db
            .update(users)
            .set({ failedLogins: 0, lockedUntil })
            .where(eq(users.id, user.id));
        } else {
          await db
            .update(users)
            .set({ failedLogins: nextFailed })
            .where(eq(users.id, user.id));
        }
        throw new AppError(
          401,
          'INVALID_CREDENTIALS',
          'Tên đăng nhập hoặc mật khẩu không đúng.',
        );
      }

      if (
        user.mustChangePassword &&
        user.tempPasswordExpiresAt &&
        user.tempPasswordExpiresAt <= now
      ) {
        throw new AppError(
          403,
          'TEMP_PASSWORD_EXPIRED',
          'Mật khẩu tạm đã hết hạn sau 7 ngày. Liên hệ quản trị viên để được cấp lại.',
        );
      }

      await db
        .update(users)
        .set({ failedLogins: 0, lockedUntil: null, lastLoginAt: now })
        .where(eq(users.id, user.id));

      const uaHeader = request.headers['user-agent'];
      const userAgent = typeof uaHeader === 'string' ? uaHeader.slice(0, 500) : null;

      const created = await createSession(db, {
        userId: user.id,
        remember: request.body.remember,
        ip,
        userAgent,
      });

      setSessionCookie(reply, created.token, request.body.remember);

      const me = await buildMe(db, { ...user, lastLoginAt: now });
      return {
        mustChangePassword: user.mustChangePassword,
        user: me,
      };
    },
  );

  r.post(
    '/api/auth/logout',
    {
      schema: {
        response: { 200: OkResponseSchema },
      },
    },
    async (request, reply) => {
      const { session } = await authenticateRequest(db, request, reply);
      await db.delete(sessions).where(eq(sessions.id, session.id));
      clearSessionCookie(reply);
      return { ok: true as const };
    },
  );

  r.post(
    '/api/auth/change-password',
    {
      schema: {
        body: ChangePasswordRequest,
        response: { 200: OkResponseSchema },
      },
    },
    async (request, reply) => {
      const { user, session } = await authenticateRequest(db, request, reply);
      const { oldPassword, newPassword } = request.body;

      const oldOk = await verifyPassword(user.passwordHash, oldPassword);
      if (!oldOk) {
        throw new AppError(400, 'INVALID_PASSWORD', 'Mật khẩu hiện tại không đúng.');
      }

      if (newPassword === oldPassword) {
        throw new AppError(
          400,
          'SAME_PASSWORD',
          'Mật khẩu mới phải khác mật khẩu hiện tại.',
        );
      }

      const newHash = await hashPassword(newPassword);
      await db
        .update(users)
        .set({
          passwordHash: newHash,
          mustChangePassword: false,
          tempPasswordExpiresAt: null,
        })
        .where(eq(users.id, user.id));

      await revokeOtherSessions(db, user.id, session.id);
      return { ok: true as const };
    },
  );

  r.get(
    '/api/auth/sessions',
    {
      schema: {
        response: { 200: z.array(SessionInfo) },
      },
    },
    async (request, reply) => {
      const { user, session } = await authenticateRequest(db, request, reply);
      const now = new Date();
      const rows = await db
        .select()
        .from(sessions)
        .where(eq(sessions.userId, user.id))
        .orderBy(desc(sessions.lastSeenAt));

      return rows
        .filter((s) => s.expiresAt > now)
        .map((s) => ({
          id: s.id,
          createdAt: s.createdAt.toISOString(),
          lastSeenAt: s.lastSeenAt.toISOString(),
          ip: s.ip,
          userAgent: s.userAgent,
          current: s.id === session.id,
        }));
    },
  );

  r.delete(
    '/api/auth/sessions/:id',
    {
      schema: {
        params: z.object({ id: z.string().min(1) }),
        response: { 200: OkResponseSchema },
      },
    },
    async (request, reply) => {
      const { user, session } = await authenticateRequest(db, request, reply);
      const deleted = await db
        .delete(sessions)
        .where(and(eq(sessions.id, request.params.id), eq(sessions.userId, user.id)))
        .returning({ id: sessions.id });

      if (deleted.length === 0) {
        throw new AppError(404, 'SESSION_NOT_FOUND', 'Không tìm thấy phiên đăng nhập.');
      }

      if (request.params.id === session.id) {
        clearSessionCookie(reply);
      }

      return { ok: true as const };
    },
  );

  r.get(
    '/api/me',
    {
      schema: {
        response: { 200: Me },
      },
    },
    async (request, reply) => {
      const { user } = await authenticateRequest(db, request, reply);
      return buildMe(db, user);
    },
  );

  r.patch(
    '/api/me',
    {
      schema: {
        body: PatchMeRequest,
        response: { 200: Me },
      },
    },
    async (request, reply) => {
      const { user } = await authenticateRequest(db, request, reply);
      const patch: Partial<typeof users.$inferInsert> = {};
      if (request.body.displayName !== undefined) {
        patch.displayName = request.body.displayName || null;
      }
      if (request.body.examDate !== undefined) {
        patch.examDate = request.body.examDate;
      }

      if (Object.keys(patch).length > 0) {
        await db.update(users).set(patch).where(eq(users.id, user.id));
      }

      const updated = (
        await db.select().from(users).where(eq(users.id, user.id)).limit(1)
      )[0]!;
      return buildMe(db, updated);
    },
  );
}
