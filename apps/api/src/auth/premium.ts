import { and, eq, isNotNull, lte } from 'drizzle-orm';
import type { Database } from '../db/index.js';
import { users, type UserRow } from '../db/schema.js';

/**
 * Cộng đúng 1 tháng dương lịch (ví dụ 05/12 -> 05/01; nếu ngày vượt số ngày cuối tháng đích
 * như 31/01 -> 28/02 hoặc 29/02 thì kẹp về ngày cuối tháng đó).
 */
export function addOneMonth(from: Date): Date {
  const year = from.getUTCFullYear();
  const month = from.getUTCMonth();
  const day = from.getUTCDate();
  const hours = from.getUTCHours();
  const minutes = from.getUTCMinutes();
  const seconds = from.getUTCSeconds();
  const ms = from.getUTCMilliseconds();

  const targetMonthIndex = month + 1;
  const targetYear = year + Math.floor(targetMonthIndex / 12);
  const normalizedMonth = targetMonthIndex % 12;
  const lastDayOfTargetMonth = new Date(Date.UTC(targetYear, normalizedMonth + 1, 0)).getUTCDate();
  const clampedDay = Math.min(day, lastDayOfTargetMonth);

  return new Date(
    Date.UTC(targetYear, normalizedMonth, clampedDay, hours, minutes, seconds, ms),
  );
}

/**
 * Tự động chuyển về gói free trong DB nếu gói Premium của user đã hết hạn.
 */
export async function syncUserPremiumExpiry(db: Database, user: UserRow): Promise<UserRow> {
  if (user.plan !== 'premium' || !user.premiumUntil) {
    return user;
  }
  if (user.premiumUntil.getTime() > Date.now()) {
    return user;
  }

  const [updated] = await db
    .update(users)
    .set({
      plan: 'free',
      premiumUntil: null,
      premiumCycle: null,
    })
    .where(eq(users.id, user.id))
    .returning();

  return (
    updated ?? {
      ...user,
      plan: 'free',
      premiumUntil: null,
      premiumCycle: null,
    }
  );
}

/**
 * Quét toàn bộ tài khoản có gói Premium quá hạn và tự động chuyển về gói miễn phí.
 */
export async function expireDuePremiumUsers(db: Database): Promise<number> {
  const now = new Date();
  const expired = await db
    .update(users)
    .set({
      plan: 'free',
      premiumUntil: null,
      premiumCycle: null,
    })
    .where(
      and(
        eq(users.plan, 'premium'),
        isNotNull(users.premiumUntil),
        lte(users.premiumUntil, now),
      ),
    )
    .returning({ id: users.id });

  return expired.length;
}
