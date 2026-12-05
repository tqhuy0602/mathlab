import crypto from 'node:crypto';
import { eq, and, ne } from 'drizzle-orm';
import type { FastifyReply } from 'fastify';
import type { Database } from '../db/index.js';
import { sessions, users, type SessionRow, type UserRow } from '../db/schema.js';

export const SESSION_COOKIE_NAME = 'mlab_sid';
export const REMEMBER_MAX_AGE_SEC = 30 * 24 * 60 * 60; // 30 ngày
export const EPHEMERAL_SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 giờ trong DB cho cookie phiên
export const TEMP_PASSWORD_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 ngày

export function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export async function createSession(
  db: Pick<Database, 'insert'>,
  params: {
    userId: string;
    remember: boolean;
    ip: string | null;
    userAgent: string | null;
  },
): Promise<{ id: string; token: string; expiresAt: Date; remember: boolean }> {
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashSessionToken(token);
  const id = crypto.randomUUID();
  const now = new Date();
  const expiresAt = new Date(
    now.getTime() + (params.remember ? REMEMBER_MAX_AGE_SEC * 1000 : EPHEMERAL_SESSION_TTL_MS),
  );

  await db.insert(sessions).values({
    id,
    tokenHash,
    userId: params.userId,
    remember: params.remember,
    createdAt: now,
    lastSeenAt: now,
    expiresAt,
    ip: params.ip,
    userAgent: params.userAgent,
  });

  return { id, token, expiresAt, remember: params.remember };
}

export function setSessionCookie(reply: FastifyReply, token: string, remember: boolean): void {
  const isProd = process.env.NODE_ENV === 'production';
  reply.setCookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
    ...(remember ? { maxAge: REMEMBER_MAX_AGE_SEC } : {}),
  });
}

export function clearSessionCookie(reply: FastifyReply): void {
  const isProd = process.env.NODE_ENV === 'production';
  reply.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
  });
}

export async function lookupSession(
  db: Database,
  rawToken: string,
): Promise<{ session: SessionRow; user: UserRow } | null> {
  const tokenHash = hashSessionToken(rawToken);
  const rows = await db
    .select({
      session: sessions,
      user: users,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(eq(sessions.tokenHash, tokenHash))
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  const now = new Date();
  if (row.session.expiresAt <= now) {
    await db.delete(sessions).where(eq(sessions.id, row.session.id));
    return null;
  }

  if (row.user.status !== 'active') {
    await db.delete(sessions).where(eq(sessions.id, row.session.id));
    return null;
  }

  if (
    (row.user.expiresAt && row.user.expiresAt <= now) ||
    (row.user.mustChangePassword &&
      row.user.tempPasswordExpiresAt &&
      row.user.tempPasswordExpiresAt <= now)
  ) {
    await db.delete(sessions).where(eq(sessions.id, row.session.id));
    return null;
  }

  await db.update(sessions).set({ lastSeenAt: now }).where(eq(sessions.id, row.session.id));
  return {
    session: { ...row.session, lastSeenAt: now },
    user: row.user,
  };
}

export async function revokeOtherSessions(
  db: Pick<Database, 'delete'>,
  userId: string,
  keepSessionId: string,
): Promise<void> {
  await db
    .delete(sessions)
    .where(and(eq(sessions.userId, userId), ne(sessions.id, keepSessionId)));
}

export async function revokeAllUserSessions(db: Pick<Database, 'delete'>, userId: string): Promise<number> {
  const deleted = await db
    .delete(sessions)
    .where(eq(sessions.userId, userId))
    .returning({ id: sessions.id });
  return deleted.length;
}
