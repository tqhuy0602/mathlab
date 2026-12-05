import type { FastifyReply, FastifyRequest } from 'fastify';
import type { Role } from '@mlab/schemas';
import type { Database } from '../db/index.js';
import type { SessionRow, UserRow } from '../db/schema.js';
import { AppError } from '../errors.js';
import { SESSION_COOKIE_NAME, clearSessionCookie, lookupSession } from './session.js';
import { syncUserPremiumExpiry } from './premium.js';

declare module 'fastify' {
  interface FastifyRequest {
    authUser?: UserRow;
    authSession?: SessionRow;
  }
}

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function verifyCsrf(request: FastifyRequest): void {
  if (SAFE_METHODS.has(request.method.toUpperCase())) return;
  const header = request.headers['x-requested-with'];
  if (header !== 'mlab') {
    throw new AppError(403, 'CSRF_REQUIRED', 'Thiếu header xác thực X-Requested-With.');
  }
}

export async function authenticateRequest(
  db: Database,
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<{ user: UserRow; session: SessionRow }> {
  const rawToken = request.cookies?.[SESSION_COOKIE_NAME];
  if (!rawToken) {
    throw new AppError(401, 'UNAUTHORIZED', 'Bạn cần đăng nhập để tiếp tục.');
  }

  const found = await lookupSession(db, rawToken);
  if (!found) {
    clearSessionCookie(reply);
    throw new AppError(401, 'UNAUTHORIZED', 'Phiên đăng nhập đã hết hạn hoặc không hợp lệ.');
  }

  const syncedUser = await syncUserPremiumExpiry(db, found.user);

  request.authUser = syncedUser;
  request.authSession = found.session;
  return { user: syncedUser, session: found.session };
}

export function assertPasswordChanged(request: FastifyRequest): void {
  if (request.authUser?.mustChangePassword) {
    throw new AppError(
      403,
      'MUST_CHANGE_PASSWORD',
      'Bạn cần đổi mật khẩu lần đầu trước khi sử dụng hệ thống.',
    );
  }
}

export function assertRole(request: FastifyRequest, allowed: Role[]): void {
  const user = request.authUser;
  if (!user || !allowed.includes(user.role)) {
    throw new AppError(403, 'FORBIDDEN', 'Bạn không có quyền thực hiện thao tác này.');
  }
}

export function isPremiumActive(user: Pick<UserRow, 'plan' | 'premiumUntil'>): boolean {
  if (user.plan !== 'premium') return false;
  if (user.premiumUntil && user.premiumUntil.getTime() <= Date.now()) return false;
  return true;
}

export function assertPremium(request: FastifyRequest): void {
  const user = request.authUser;
  if (!user || !isPremiumActive(user)) {
    throw new AppError(
      403,
      'PREMIUM_REQUIRED',
      'Tính năng này dành riêng cho tài khoản MATLAB Lab Premium.',
    );
  }
}
