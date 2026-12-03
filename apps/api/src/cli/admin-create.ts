import crypto from 'node:crypto';
import { eq } from 'drizzle-orm';
import { createDb } from '../db/index.js';
import { users } from '../db/schema.js';
import { hashPassword } from '../auth/password.js';

const USERNAME_RE = /^[a-zA-Z0-9._-]+$/;

async function main(): Promise<void> {
  const [, , rawUsername, password] = process.argv;

  if (!rawUsername || !password) {
    console.error('Cách dùng: pnpm admin:create <username> <password>');
    process.exit(1);
  }

  const username = rawUsername.trim().toLowerCase();
  if (username.length === 0 || username.length > 64 || !USERNAME_RE.test(username)) {
    console.error(
      'Lỗi: Tên đăng nhập chỉ được chứa chữ, số và ký tự . _ - (1–64 ký tự).',
    );
    process.exit(1);
  }

  if (password.length < 8) {
    console.error('Lỗi: Mật khẩu phải có ít nhất 8 ký tự.');
    process.exit(1);
  }

  const dbDir = process.env.PGLITE_DIR ?? './data/pg';
  const { client, db } = await createDb(dbDir);

  try {
    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.username, username))
      .limit(1);

    if (existing.length > 0) {
      console.error(`Lỗi: Tài khoản "${username}" đã tồn tại.`);
      process.exitCode = 1;
      return;
    }

    const passwordHash = await hashPassword(password);
    await db.insert(users).values({
      id: crypto.randomUUID(),
      username,
      displayName: 'Quản trị viên',
      cohort: null,
      role: 'admin',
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
      deletedAt: null,
      createdAt: new Date(),
    });

    console.log(`Đã tạo tài khoản quản trị viên "${username}" thành công.`);
  } finally {
    await client.close();
  }
}

main().catch((err) => {
  console.error('Lỗi khi tạo tài khoản quản trị viên:', err);
  process.exit(1);
});
