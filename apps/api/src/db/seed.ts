import crypto from 'node:crypto';
import { eq } from 'drizzle-orm';
import type { Database } from './index.js';
import { users } from './schema.js';
import { hashPassword } from '../auth/password.js';

export interface SeedResult {
  created: string[];
}

export async function seedDefaultUsers(db: Database): Promise<SeedResult> {
  const created: string[] = [];

  const production = process.env.NODE_ENV === 'production';
  const demoEnabled = process.env.SEED_DEMO_USERS === 'true';
  const accounts = [
    {
      username: (process.env.ADMIN_USERNAME ?? 'admin').trim().toLowerCase(),
      password: process.env.ADMIN_PASSWORD ?? (demoEnabled && !production ? 'Admin@123456' : ''),
      displayName: 'Quản trị viên',
      cohort: 'Giảng viên',
      role: 'admin' as const,
      plan: 'premium' as const,
    },
    {
      username: (process.env.DEMO_USERNAME ?? 'demo').trim().toLowerCase(),
      password: demoEnabled ? (process.env.DEMO_PASSWORD ?? (production ? '' : 'Demo@123456')) : '',
      displayName: 'Sinh viên Demo',
      cohort: 'MATLAB-Demo',
      role: 'student' as const,
      plan: 'free' as const,
    },
  ];

  for (const acc of accounts) {
    if (!acc.username || !acc.password) continue;
    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.username, acc.username))
      .limit(1);

    if (existing.length > 0) continue;

    const passwordHash = await hashPassword(acc.password);
    await db.insert(users).values({
      id: crypto.randomUUID(),
      username: acc.username,
      displayName: acc.displayName,
      cohort: acc.cohort,
      role: acc.role,
      passwordHash,
      mustChangePassword: false,
      tempPasswordExpiresAt: null,
      status: 'active',
      expiresAt: null,
      failedLogins: 0,
      lockedUntil: null,
      createdBy: null,
      lastLoginAt: null,
      examDate: null,
      plan: acc.plan,
      premiumUntil: null,
      premiumCycle: null,
      deletedAt: null,
      createdAt: new Date(),
    });
    created.push(acc.username);
  }

  return { created };
}
