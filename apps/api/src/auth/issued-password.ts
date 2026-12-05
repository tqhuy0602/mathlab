import { and, eq } from 'drizzle-orm';
import type { Database } from '../db/index.js';
import { passwordResetRequests, registrationRequests, type UserRow } from '../db/schema.js';
import { TEMP_PASSWORD_TTL_MS } from './session.js';

export async function clearIssuedPasswords(db: Pick<Database, 'update'>, userId: string) {
  await db
    .update(registrationRequests)
    .set({ issuedPassword: null, passwordClaimed: true })
    .where(
      and(
        eq(registrationRequests.createdUserId, userId),
        eq(registrationRequests.status, 'approved'),
      ),
    );
  await db
    .update(passwordResetRequests)
    .set({ issuedPassword: null, passwordClaimed: true })
    .where(
      and(eq(passwordResetRequests.userId, userId), eq(passwordResetRequests.status, 'approved')),
    );
}

export function availableIssuedPassword(
  request: {
    status: string;
    passwordClaimed: boolean;
    issuedPassword: string | null;
    reviewedAt: Date | null;
  },
  user: UserRow | undefined,
): string | null {
  const expiresAt = user?.tempPasswordExpiresAt?.getTime();
  if (
    request.status !== 'approved' ||
    request.passwordClaimed ||
    !request.reviewedAt ||
    user?.status !== 'active' ||
    (user.expiresAt && user.expiresAt.getTime() <= Date.now()) ||
    !user.mustChangePassword ||
    !expiresAt ||
    expiresAt <= Date.now() ||
    expiresAt !== request.reviewedAt.getTime() + TEMP_PASSWORD_TTL_MS
  ) {
    return null;
  }
  return request.issuedPassword;
}
