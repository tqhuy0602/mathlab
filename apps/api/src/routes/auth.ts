import crypto from 'node:crypto';
import { eq, and, desc } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import {
  ChangePasswordRequest,
  ForgotPasswordRequest,
  ForgotPasswordResponse,
  ForgotPasswordStatusResponse,
  LoginRequest,
  LoginResponse,
  Me,
  RegisterRequest,
  RegisterResponse,
  RegistrationStatusResponse,
  RequestStatusLookup,
  SessionInfo,
} from '@mlab/schemas';
import type { Database } from '../db/index.js';
import {
  passwordResetRequests,
  registrationRequests,
  sessions,
  users,
  type UserRow,
} from '../db/schema.js';
import { AppError } from '../errors.js';
import { hashPassword, verifyPassword } from '../auth/password.js';
import {
  SESSION_COOKIE_NAME,
  hashSessionToken,
  clearSessionCookie,
  createSession,
  revokeOtherSessions,
  setSessionCookie,
} from '../auth/session.js';
import { availableIssuedPassword, clearIssuedPasswords } from '../auth/issued-password.js';
import { buildMe } from '../auth/me.js';
import { authenticateRequest } from '../auth/middleware.js';
import type { SlidingWindowLimiter } from '../rate-limit.js';

const MAX_FAILED_LOGINS = 5;
const ACCOUNT_LOCK_MS = 15 * 60 * 1000; // 15 phút
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomFromAlphabet(length: number): string {
  let out = '';
  for (let i = 0; i < length; i++) {
    out += CODE_ALPHABET[crypto.randomInt(0, CODE_ALPHABET.length)];
  }
  return out;
}

function generateReferenceCode(prefix: 'DK' | 'MK'): string {
  return `${prefix}-${randomFromAlphabet(8)}`;
}

function generateClaimCode(): string {
  return `${randomFromAlphabet(4)}-${randomFromAlphabet(4)}-${randomFromAlphabet(4)}`;
}

function normalizeClaimCode(code: string): string {
  return code.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
}

function hashClaimCode(code: string): string {
  return crypto.createHash('sha256').update(normalizeClaimCode(code)).digest('hex');
}

function matchesClaimCode(expectedHash: string, candidateCode: string): boolean {
  const actualHash = hashClaimCode(candidateCode);
  const a = Buffer.from(expectedHash, 'hex');
  const b = Buffer.from(actualHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function invalidCredentials(): AppError {
  return new AppError(401, 'INVALID_CREDENTIALS', 'Tên đăng nhập hoặc mật khẩu không đúng.');
}

function assertLoginAllowed(user: UserRow, now: Date): void {
  if (user.status !== 'active') {
    throw new AppError(403, 'ACCOUNT_LOCKED', 'Tài khoản đã bị khóa. Liên hệ quản trị viên.');
  }
  if (user.expiresAt && user.expiresAt <= now) {
    throw new AppError(403, 'ACCOUNT_EXPIRED', 'Tài khoản đã hết hạn. Liên hệ quản trị viên.');
  }
  if (user.lockedUntil && user.lockedUntil > now) {
    const mins = Math.ceil((user.lockedUntil.getTime() - now.getTime()) / 60000);
    throw new AppError(
      429,
      'ACCOUNT_TEMP_LOCKED',
      `Tài khoản bị khóa tạm do nhập sai nhiều lần. Vui lòng thử lại sau ${mins} phút.`,
    );
  }
}

const OkResponseSchema = z.object({ ok: z.literal(true) });

const PatchMeRequest = z.object({
  displayName: z.string().trim().max(100).nullable().optional(),
  examDate: z
    .string()
    .date('Ngày thi phải hợp lệ và theo định dạng YYYY-MM-DD')
    .nullable()
    .optional(),
});

export interface AuthRoutesDeps {
  db: Database;
  loginIpLimiter: SlidingWindowLimiter;
  registerIpLimiter: SlidingWindowLimiter;
  statusCheckLimiter: SlidingWindowLimiter;
}

export async function registerAuthRoutes(
  app: FastifyInstance,
  deps: AuthRoutesDeps,
): Promise<void> {
  const r = app.withTypeProvider<ZodTypeProvider>();
  const { db, loginIpLimiter, registerIpLimiter, statusCheckLimiter } = deps;

  r.post(
    '/api/auth/login',
    {
      schema: {
        body: LoginRequest,
        response: { 200: LoginResponse },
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
          `Bạn thao tác quá nhanh. Thử lại sau ${limit.retryAfterSec} giây.`,
        );
      }

      const normalizedUsername = request.body.username.trim().toLowerCase();
      const found = await db
        .select()
        .from(users)
        .where(eq(users.username, normalizedUsername))
        .limit(1);

      const user = found[0];
      if (!user) throw invalidCredentials();
      assertLoginAllowed(user, new Date());
      const passwordValid = await verifyPassword(user.passwordHash, request.body.password);
      const previousToken = request.cookies[SESSION_COOKIE_NAME];

      const result = await db.transaction(async (tx) => {
        const [current] = await tx.select().from(users).where(eq(users.id, user.id)).for('update');
        if (!current || current.passwordHash !== user.passwordHash) throw invalidCredentials();

        const now = new Date();
        assertLoginAllowed(current, now);
        if (!passwordValid) {
          const failedLogins = current.failedLogins + 1;
          const lock = failedLogins >= MAX_FAILED_LOGINS;
          await tx.update(users)
            .set({
              failedLogins: lock ? 0 : failedLogins,
              lockedUntil: lock ? new Date(now.getTime() + ACCOUNT_LOCK_MS) : null,
            })
            .where(eq(users.id, current.id));
          return null;
        }

        if (current.mustChangePassword &&
            current.tempPasswordExpiresAt &&
            current.tempPasswordExpiresAt <= now) {
          throw new AppError(
            403,
            'TEMP_PASSWORD_EXPIRED',
            'Mật khẩu tạm đã hết hạn sau 7 ngày. Liên hệ quản trị viên để được cấp lại.',
          );
        }

        await tx.update(users)
          .set({ failedLogins: 0, lockedUntil: null, lastLoginAt: now })
          .where(eq(users.id, current.id));
        await clearIssuedPasswords(tx, current.id);

        if (previousToken) {
          await tx.delete(sessions).where(eq(sessions.tokenHash, hashSessionToken(previousToken)));
        }
        const created = await createSession(tx, {
          userId: current.id,
          remember: request.body.remember,
          ip,
          userAgent: request.headers['user-agent']?.slice(0, 500) ?? null,
        });
        return { created, me: await buildMe(tx, current) };
      });

      if (!result) throw invalidCredentials();
      setSessionCookie(reply, result.created.token, result.created.remember);
      return { mustChangePassword: result.me.mustChangePassword, user: result.me };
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
      const token = request.cookies[SESSION_COOKIE_NAME];
      if (token) await db.delete(sessions).where(eq(sessions.tokenHash, hashSessionToken(token)));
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
      const limit = loginIpLimiter.checkAndConsume(`change-password:${user.id}`);
      if (!limit.allowed) {
        reply.header('Retry-After', String(limit.retryAfterSec));
        throw new AppError(
          429,
          'RATE_LIMITED',
          `Bạn thao tác quá nhanh. Thử lại sau ${limit.retryAfterSec} giây.`,
        );
      }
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
      await db.transaction(async (tx) => {
        const [updated] = await tx
          .update(users)
          .set({ passwordHash: newHash, mustChangePassword: false, tempPasswordExpiresAt: null })
          .where(and(eq(users.id, user.id), eq(users.passwordHash, user.passwordHash)))
          .returning({ id: users.id });

        const [activeSession] = await tx.select({ id: sessions.id }).from(sessions)
          .where(and(eq(sessions.id, session.id), eq(sessions.userId, user.id)));
        if (!updated || !activeSession || session.expiresAt <= new Date()) {
          throw new AppError(401, 'UNAUTHORIZED', 'Phiên đăng nhập đã hết hạn hoặc không hợp lệ.');
        }

        await revokeOtherSessions(tx, user.id, session.id);
        await clearIssuedPasswords(tx, user.id);
      });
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

  // ---------- Đăng ký tài khoản & xác nhận chuyển tiền ----------
  r.post(
    '/api/auth/register',
    {
      schema: {
        body: RegisterRequest,
        response: { 201: RegisterResponse },
      },
    },
    async (request, reply) => {
      const ip = request.ip ?? 'unknown';
      const limit = registerIpLimiter.checkAndConsume(ip);
      if (!limit.allowed) {
        reply.header('Retry-After', String(limit.retryAfterSec));
        throw new AppError(
          429,
          'RATE_LIMITED',
          `Bạn gửi yêu cầu quá nhanh. Thử lại sau ${limit.retryAfterSec} giây.`,
        );
      }

      const normalizedUsername = request.body.username.trim().toLowerCase();
      const fullName = request.body.fullName.trim();
      const school = request.body.school.trim();
      const transferNote = request.body.transferNote?.trim() || null;

      const result = await db.transaction(async (tx) => {
        const existingUser = await tx
          .select({ id: users.id })
          .from(users)
          .where(eq(users.username, normalizedUsername))
          .limit(1);

        if (existingUser.length > 0) {
          throw new AppError(
            409,
            'USERNAME_EXISTS',
            'Tên đăng nhập này đã tồn tại. Vui lòng chọn tên đăng nhập khác.',
          );
        }

        const existingPending = await tx
          .select({ id: registrationRequests.id })
          .from(registrationRequests)
          .where(
            and(
              eq(registrationRequests.username, normalizedUsername),
              eq(registrationRequests.status, 'pending'),
            ),
          )
          .limit(1);

        if (existingPending.length > 0) {
          throw new AppError(
            409,
            'REGISTRATION_PENDING',
            'Tên đăng nhập này đã gửi yêu cầu đăng ký và đang chờ Admin xác nhận. Bạn có thể dùng mã tra cứu để kiểm tra trạng thái.',
          );
        }

        const now = new Date();
        const id = crypto.randomUUID();
        const referenceCode = generateReferenceCode('DK');
        const claimCode = generateClaimCode();
        const claimCodeHash = hashClaimCode(claimCode);

        await tx.insert(registrationRequests).values({
          id,
          referenceCode,
          claimCodeHash,
          username: normalizedUsername,
          fullName,
          school,
          transferNote,
          paymentConfirmed: true,
          paymentConfirmedAt: now,
          status: 'pending',
          issuedPassword: null,
          passwordClaimed: false,
          createdUserId: null,
          reviewedBy: null,
          reviewedAt: null,
          rejectReason: null,
          createdAt: now,
        });

        return {
          id,
          referenceCode,
          claimCode,
          username: normalizedUsername,
          fullName,
          school,
          status: 'pending' as const,
          paymentConfirmedAt: now.toISOString(),
          createdAt: now.toISOString(),
        };
      });
      return reply.status(201).send(result);
    },
  );

  r.post(
    '/api/auth/register/status',
    {
      schema: {
        body: RequestStatusLookup,
        response: { 200: RegistrationStatusResponse },
      },
    },
    async (request, reply) => {
      const ip = request.ip ?? 'unknown';
      const limit = statusCheckLimiter.checkAndConsume(ip);
      if (!limit.allowed) {
        reply.header('Retry-After', String(limit.retryAfterSec));
        throw new AppError(
          429,
          'RATE_LIMITED',
          `Bạn kiểm tra quá nhanh. Thử lại sau ${limit.retryAfterSec} giây.`,
        );
      }

      const normalizedUsername = request.body.username.trim().toLowerCase();
      const rows = await db
        .select({ request: registrationRequests, user: users })
        .from(registrationRequests)
        .leftJoin(users, eq(users.id, registrationRequests.createdUserId))
        .where(eq(registrationRequests.username, normalizedUsername))
        .orderBy(desc(registrationRequests.createdAt));

      const matchedRow = rows.find((row) =>
        matchesClaimCode(row.request.claimCodeHash, request.body.claimCode),
      );

      if (!matchedRow) {
        throw new AppError(
          404,
          'REQUEST_NOT_FOUND',
          'Không tìm thấy yêu cầu đăng ký. Vui lòng kiểm tra lại tên đăng nhập và mã tra cứu.',
        );
      }

      const { request: matched, user } = matchedRow;
      return {
        id: matched.id,
        referenceCode: matched.referenceCode,
        username: matched.username,
        fullName: matched.fullName,
        school: matched.school,
        status: matched.status,
        paymentConfirmedAt: matched.paymentConfirmedAt.toISOString(),
        createdAt: matched.createdAt.toISOString(),
        reviewedAt: matched.reviewedAt ? matched.reviewedAt.toISOString() : null,
        rejectReason: matched.rejectReason,
        issuedPassword: availableIssuedPassword(matched, user ?? undefined),
        passwordClaimed: matched.passwordClaimed,
      };
    },
  );

  // ---------- Quên mật khẩu ----------
  r.post(
    '/api/auth/forgot-password',
    {
      schema: {
        body: ForgotPasswordRequest,
        response: { 201: ForgotPasswordResponse },
      },
    },
    async (request, reply) => {
      const ip = request.ip ?? 'unknown';
      const limit = registerIpLimiter.checkAndConsume(ip);
      if (!limit.allowed) {
        reply.header('Retry-After', String(limit.retryAfterSec));
        throw new AppError(
          429,
          'RATE_LIMITED',
          `Bạn gửi yêu cầu quá nhanh. Thử lại sau ${limit.retryAfterSec} giây.`,
        );
      }

      const normalizedUsername = request.body.username.trim().toLowerCase();
      const result = await db.transaction(async (tx) => {
        const [user] = await tx
          .select()
          .from(users)
          .where(eq(users.username, normalizedUsername))
          .limit(1);

        if (!user || user.status === 'deleted') {
          throw new AppError(
            404,
            'USER_NOT_FOUND',
            'Không tìm thấy tài khoản với tên đăng nhập này.',
          );
        }

        if (user.status === 'locked') {
          throw new AppError(
            403,
            'ACCOUNT_LOCKED',
            'Tài khoản này đang bị khóa. Vui lòng liên hệ trực tiếp quản trị viên.',
          );
        }

        const existingPending = await tx
          .select({ id: passwordResetRequests.id })
          .from(passwordResetRequests)
          .where(
            and(
              eq(passwordResetRequests.userId, user.id),
              eq(passwordResetRequests.status, 'pending'),
            ),
          )
          .limit(1);

        if (existingPending.length > 0) {
          throw new AppError(
            409,
            'RESET_ALREADY_PENDING',
            'Tài khoản này đang có yêu cầu cấp lại mật khẩu chờ duyệt. Hãy dùng mã tra cứu để kiểm tra trạng thái.',
          );
        }

        const now = new Date();
        const id = crypto.randomUUID();
        const referenceCode = generateReferenceCode('MK');
        const claimCode = generateClaimCode();
        const claimCodeHash = hashClaimCode(claimCode);

        await tx.insert(passwordResetRequests).values({
          id,
          referenceCode,
          claimCodeHash,
          userId: user.id,
          username: user.username,
          fullName: request.body.fullName?.trim() || null,
          note: request.body.note?.trim() || null,
          status: 'pending',
          issuedPassword: null,
          passwordClaimed: false,
          reviewedBy: null,
          reviewedAt: null,
          rejectReason: null,
          createdAt: now,
        });

        return {
          id,
          referenceCode,
          claimCode,
          username: user.username,
          status: 'pending' as const,
          createdAt: now.toISOString(),
        };
      });
      return reply.status(201).send(result);
    },
  );

  r.post(
    '/api/auth/forgot-password/status',
    {
      schema: {
        body: RequestStatusLookup,
        response: { 200: ForgotPasswordStatusResponse },
      },
    },
    async (request, reply) => {
      const ip = request.ip ?? 'unknown';
      const limit = statusCheckLimiter.checkAndConsume(ip);
      if (!limit.allowed) {
        reply.header('Retry-After', String(limit.retryAfterSec));
        throw new AppError(
          429,
          'RATE_LIMITED',
          `Bạn kiểm tra quá nhanh. Thử lại sau ${limit.retryAfterSec} giây.`,
        );
      }

      const normalizedUsername = request.body.username.trim().toLowerCase();
      const rows = await db
        .select({ request: passwordResetRequests, user: users })
        .from(passwordResetRequests)
        .leftJoin(users, eq(users.id, passwordResetRequests.userId))
        .where(eq(passwordResetRequests.username, normalizedUsername))
        .orderBy(desc(passwordResetRequests.createdAt));

      const matchedRow = rows.find((row) =>
        matchesClaimCode(row.request.claimCodeHash, request.body.claimCode),
      );

      if (!matchedRow) {
        throw new AppError(
          404,
          'REQUEST_NOT_FOUND',
          'Không tìm thấy yêu cầu cấp lại mật khẩu. Vui lòng kiểm tra lại tên đăng nhập và mã tra cứu.',
        );
      }

      const { request: matched, user } = matchedRow;
      return {
        id: matched.id,
        referenceCode: matched.referenceCode,
        username: matched.username,
        status: matched.status,
        createdAt: matched.createdAt.toISOString(),
        reviewedAt: matched.reviewedAt ? matched.reviewedAt.toISOString() : null,
        rejectReason: matched.rejectReason,
        issuedPassword: availableIssuedPassword(matched, user ?? undefined),
        passwordClaimed: matched.passwordClaimed,
      };
    },
  );
}
