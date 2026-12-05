import { eq, and, sql } from 'drizzle-orm';
import { levelFromXp, type Me } from '@mlab/schemas';
import type { Database } from '../db/index.js';
import { submissions, xpEvents, type UserRow } from '../db/schema.js';
import { isPremiumActive } from './middleware.js';

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

function toVnDayKey(date: Date): string {
  const vn = new Date(date.getTime() + VN_OFFSET_MS);
  return vn.toISOString().slice(0, 10);
}

function addDaysToKey(dayKey: string, delta: number): string {
  const d = new Date(`${dayKey}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

async function computeStreak(db: Pick<Database, 'select'>, userId: string): Promise<number> {
  const rows = await db
    .select({ createdAt: submissions.createdAt })
    .from(submissions)
    .where(and(eq(submissions.userId, userId), eq(submissions.verdict, 'accepted')));

  if (rows.length === 0) return 0;

  const days = new Set<string>();
  for (const r of rows) {
    days.add(toVnDayKey(r.createdAt));
  }

  const today = toVnDayKey(new Date());
  let cursor = days.has(today) ? today : addDaysToKey(today, -1);
  if (!days.has(cursor)) return 0;

  let streak = 0;
  while (days.has(cursor)) {
    streak++;
    cursor = addDaysToKey(cursor, -1);
  }
  return streak;
}

export async function buildMe(db: Pick<Database, 'select'>, user: UserRow): Promise<Me> {
  const xpRows = await db
    .select({
      total: sql<number>`COALESCE(SUM(${xpEvents.amount}), 0)::int`,
    })
    .from(xpEvents)
    .where(eq(xpEvents.userId, user.id));

  const xp = Number(xpRows[0]?.total ?? 0);
  const { level, nextLevelXp } = levelFromXp(xp);
  const streak = await computeStreak(db, user.id);

  const activePremium = isPremiumActive(user);

  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    role: user.role,
    mustChangePassword: user.mustChangePassword,
    xp,
    level,
    nextLevelXp,
    streak,
    examDate: user.examDate,
    plan: activePremium ? 'premium' : 'free',
    isPremium: activePremium,
    premiumUntil: activePremium && user.premiumUntil ? user.premiumUntil.toISOString() : null,
    premiumCycle: activePremium ? (user.premiumCycle ?? null) : null,
  };
}
