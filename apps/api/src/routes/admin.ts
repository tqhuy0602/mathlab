import crypto from 'node:crypto';
import { eq, desc, inArray } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import {
  AdminUser,
  CreateUserRequest,
  CreateUserResponse,
  ImportPreviewRow,
  Role,
  type Role as RoleType,
} from '@mlab/schemas';
import type { Database } from '../db/index.js';
import { adminAuditLog, users, type UserRow } from '../db/schema.js';
import { AppError } from '../errors.js';
import { generateTempPassword, hashPassword } from '../auth/password.js';
import { TEMP_PASSWORD_TTL_MS, revokeAllUserSessions } from '../auth/session.js';
import {
  assertPasswordChanged,
  assertRole,
  authenticateRequest,
} from '../auth/middleware.js';

const USERNAME_RE = /^[a-zA-Z0-9._-]+$/;

const AdminUsersQuery = z.object({
  q: z.string().optional(),
  cohort: z.string().optional(),
  role: Role.optional(),
  status: z.enum(['active', 'locked', 'deleted']).optional(),
});

const PatchAdminUserRequest = z.object({
  displayName: z.string().trim().max(100).nullable().optional(),
  cohort: z.string().trim().max(50).nullable().optional(),
  role: Role.optional(),
  status: z.enum(['active', 'locked']).optional(),
  expiresAt: z.string().datetime().nullable().optional(),
});

const CsvBodySchema = z.union([z.string(), z.object({ csv: z.string() })]);

const AuditLogQuery = z.object({
  limit: z.coerce.number().int().min(1).max(500).default(100),
  offset: z.coerce.number().int().min(0).default(0),
  action: z.string().optional(),
  targetUserId: z.string().optional(),
});

const AuditLogEntry = z.object({
  id: z.string(),
  actorId: z.string().nullable(),
  actorUsername: z.string().nullable(),
  action: z.string(),
  targetUserId: z.string().nullable(),
  targetUsername: z.string().nullable(),
  meta: z.record(z.string(), z.unknown()),
  createdAt: z.string(),
});

function toAdminUser(u: UserRow): z.infer<typeof AdminUser> {
  return {
    id: u.id,
    username: u.username,
    displayName: u.displayName,
    cohort: u.cohort,
    role: u.role,
    status: u.status,
    lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : null,
    expiresAt: u.expiresAt ? u.expiresAt.toISOString() : null,
    mustChangePassword: u.mustChangePassword,
  };
}

async function writeAuditLog(
  db: Database,
  entry: {
    actorId: string;
    action: string;
    targetUserId?: string | null;
    meta?: Record<string, unknown>;
  },
): Promise<void> {
  await db.insert(adminAuditLog).values({
    id: crypto.randomUUID(),
    actorId: entry.actorId,
    action: entry.action,
    targetUserId: entry.targetUserId ?? null,
    meta: entry.meta ?? {},
    createdAt: new Date(),
  });
}

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let cur = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      fields.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  fields.push(cur);
  return fields;
}

function extractCsvString(body: string | { csv: string }): string {
  return typeof body === 'string' ? body : body.csv;
}

async function parseAndValidateCsv(
  db: Database,
  rawCsv: string,
): Promise<Array<z.infer<typeof ImportPreviewRow>>> {
  const cleaned = rawCsv.replace(/^\uFEFF/, '');
  const rawLines = cleaned.split(/\r?\n/);

  const parsedEntries: Array<{ line: number; fields: string[] }> = [];
  let headerChecked = false;

  for (let i = 0; i < rawLines.length; i++) {
    const rawLine = rawLines[i]!;
    if (rawLine.trim().length === 0) continue;

    const fields = parseCsvLine(rawLine).map((f) => f.trim());
    if (!headerChecked) {
      headerChecked = true;
      const first = (fields[0] ?? '').toLowerCase();
      if (first === 'username') {
        continue;
      }
    }
    parsedEntries.push({ line: i + 1, fields });
  }

  const candidateUsernames = Array.from(
    new Set(
      parsedEntries
        .map((e) => (e.fields[0] ?? '').toLowerCase())
        .filter((u) => u.length > 0),
    ),
  );

  const existingSet = new Set<string>();
  if (candidateUsernames.length > 0) {
    const existingRows = await db
      .select({ username: users.username })
      .from(users)
      .where(inArray(users.username, candidateUsernames));
    for (const row of existingRows) {
      existingSet.add(row.username);
    }
  }

  const seenInCsv = new Set<string>();
  const preview: Array<z.infer<typeof ImportPreviewRow>> = [];

  for (const entry of parsedEntries) {
    const rawUsername = (entry.fields[0] ?? '').trim();
    const username = rawUsername.toLowerCase();
    const rawDisplayName = (entry.fields[1] ?? '').trim();
    const rawCohort = (entry.fields[2] ?? '').trim();
    const rawRole = (entry.fields[3] ?? '').trim().toLowerCase();

    const errors: string[] = [];

    if (!username) {
      errors.push('Thiếu tên đăng nhập.');
    } else if (username.length > 64 || !USERNAME_RE.test(username)) {
      errors.push('Tên đăng nhập chỉ được chứa chữ, số và ký tự . _ - (tối đa 64 ký tự).');
    } else if (seenInCsv.has(username)) {
      errors.push('Tên đăng nhập bị trùng trong file CSV.');
    } else if (existingSet.has(username)) {
      errors.push('Tên đăng nhập đã tồn tại trong hệ thống.');
    }

    if (username) {
      seenInCsv.add(username);
    }

    if (rawDisplayName.length > 100) {
      errors.push('Tên hiển thị quá 100 ký tự.');
    }

    if (rawCohort.length > 50) {
      errors.push('Tên lớp quá 50 ký tự.');
    }

    let role: RoleType = 'student';
    if (rawRole.length > 0) {
      const parsedRole = Role.safeParse(rawRole);
      if (parsedRole.success) {
        role = parsedRole.data;
      } else {
        errors.push(`Vai trò không hợp lệ: "${rawRole}".`);
      }
    }

    preview.push({
      line: entry.line,
      username,
      displayName: rawDisplayName.length > 0 ? rawDisplayName : null,
      cohort: rawCohort.length > 0 ? rawCohort : null,
      role,
      error: errors.length > 0 ? errors.join(' ') : null,
    });
  }

  return preview;
}

export interface AdminRoutesDeps {
  db: Database;
}

export async function registerAdminRoutes(
  app: FastifyInstance,
  deps: AdminRoutesDeps,
): Promise<void> {
  const r = app.withTypeProvider<ZodTypeProvider>();
  const { db } = deps;

  r.get(
    '/api/admin/users',
    {
      schema: {
        querystring: AdminUsersQuery,
        response: { 200: z.array(AdminUser) },
      },
    },
    async (request, reply) => {
      await authenticateRequest(db, request, reply);
      assertPasswordChanged(request);
      assertRole(request, ['admin']);

      const rows = await db.select().from(users).orderBy(desc(users.createdAt));
      const { q, cohort, role, status } = request.query;

      let filtered = rows;
      if (q && q.trim().length > 0) {
        const qLower = q.trim().toLowerCase();
        filtered = filtered.filter(
          (u) =>
            u.username.toLowerCase().includes(qLower) ||
            (u.displayName ?? '').toLowerCase().includes(qLower),
        );
      }
      if (cohort) {
        const cLower = cohort.trim().toLowerCase();
        filtered = filtered.filter(
          (u) => (u.cohort ?? '').toLowerCase() === cLower,
        );
      }
      if (role) {
        filtered = filtered.filter((u) => u.role === role);
      }
      if (status) {
        filtered = filtered.filter((u) => u.status === status);
      }

      return filtered.map(toAdminUser);
    },
  );

  r.post(
    '/api/admin/users',
    {
      schema: {
        body: CreateUserRequest,
        response: { 201: CreateUserResponse },
      },
    },
    async (request, reply) => {
      const { user: actor } = await authenticateRequest(db, request, reply);
      assertPasswordChanged(request);
      assertRole(request, ['admin']);

      const normalizedUsername = request.body.username.trim().toLowerCase();
      const existing = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.username, normalizedUsername))
        .limit(1);

      if (existing.length > 0) {
        throw new AppError(409, 'USERNAME_EXISTS', 'Tên đăng nhập đã tồn tại.');
      }

      const tempPassword = generateTempPassword(10);
      const passwordHash = await hashPassword(tempPassword);
      const now = new Date();
      const id = crypto.randomUUID();
      const expiresAt = request.body.expiresAt ? new Date(request.body.expiresAt) : null;

      const newRow: typeof users.$inferInsert = {
        id,
        username: normalizedUsername,
        displayName: request.body.displayName?.trim() || null,
        cohort: request.body.cohort?.trim() || null,
        role: request.body.role,
        passwordHash,
        mustChangePassword: true,
        tempPasswordExpiresAt: new Date(now.getTime() + TEMP_PASSWORD_TTL_MS),
        status: 'active',
        expiresAt,
        failedLogins: 0,
        lockedUntil: null,
        createdBy: actor.id,
        lastLoginAt: null,
        examDate: null,
        deletedAt: null,
        createdAt: now,
      };

      const [inserted] = await db.insert(users).values(newRow).returning();
      if (!inserted) {
        throw new AppError(500, 'INTERNAL_ERROR', 'Không thể tạo tài khoản.');
      }

      await writeAuditLog(db, {
        actorId: actor.id,
        action: 'create_user',
        targetUserId: inserted.id,
        meta: {
          username: inserted.username,
          role: inserted.role,
          cohort: inserted.cohort,
        },
      });

      return reply.status(201).send({
        user: toAdminUser(inserted),
        tempPassword,
      });
    },
  );

  r.post(
    '/api/admin/users/import',
    {
      schema: {
        body: CsvBodySchema,
        response: { 200: z.array(ImportPreviewRow) },
      },
    },
    async (request, reply) => {
      await authenticateRequest(db, request, reply);
      assertPasswordChanged(request);
      assertRole(request, ['admin']);

      const rawCsv = extractCsvString(request.body);
      return parseAndValidateCsv(db, rawCsv);
    },
  );

  r.post(
    '/api/admin/users/import/commit',
    {
      schema: {
        body: CsvBodySchema,
      },
    },
    async (request, reply) => {
      const { user: actor } = await authenticateRequest(db, request, reply);
      assertPasswordChanged(request);
      assertRole(request, ['admin']);

      const rawCsv = extractCsvString(request.body);
      const preview = await parseAndValidateCsv(db, rawCsv);
      const validRows = preview.filter((row) => row.error === null);

      if (validRows.length === 0) {
        throw new AppError(
          400,
          'NO_VALID_ROWS',
          'Không có dòng hợp lệ nào để nhập tài khoản.',
        );
      }

      const now = new Date();
      const tempPasswordExpiresAt = new Date(now.getTime() + TEMP_PASSWORD_TTL_MS);
      const credentials: Array<{ username: string; tempPassword: string }> = [];

      for (const row of validRows) {
        const tempPassword = generateTempPassword(10);
        const passwordHash = await hashPassword(tempPassword);
        await db.insert(users).values({
          id: crypto.randomUUID(),
          username: row.username,
          displayName: row.displayName,
          cohort: row.cohort,
          role: row.role,
          passwordHash,
          mustChangePassword: true,
          tempPasswordExpiresAt,
          status: 'active',
          expiresAt: null,
          failedLogins: 0,
          lockedUntil: null,
          createdBy: actor.id,
          lastLoginAt: null,
          examDate: null,
          deletedAt: null,
          createdAt: now,
        });
        credentials.push({ username: row.username, tempPassword });
      }

      await writeAuditLog(db, {
        actorId: actor.id,
        action: 'import_users',
        meta: {
          count: credentials.length,
          usernames: credentials.map((c) => c.username),
        },
      });

      const csvOutput = [
        'username,temp_password',
        ...credentials.map((c) => `${c.username},${c.tempPassword}`),
      ].join('\n');

      return reply
        .header('Content-Type', 'text/csv; charset=utf-8')
        .header('Content-Disposition', 'attachment; filename="users-temp-passwords.csv"')
        .send(csvOutput);
    },
  );

  r.patch(
    '/api/admin/users/:id',
    {
      schema: {
        params: z.object({ id: z.string().min(1) }),
        body: PatchAdminUserRequest,
        response: { 200: AdminUser },
      },
    },
    async (request, reply) => {
      const { user: actor } = await authenticateRequest(db, request, reply);
      assertPasswordChanged(request);
      assertRole(request, ['admin']);

      const targetId = request.params.id;
      const [target] = await db
        .select()
        .from(users)
        .where(eq(users.id, targetId))
        .limit(1);

      if (!target || target.status === 'deleted') {
        throw new AppError(404, 'USER_NOT_FOUND', 'Không tìm thấy tài khoản.');
      }

      if (target.id === actor.id) {
        if (request.body.status === 'locked') {
          throw new AppError(
            400,
            'CANNOT_MODIFY_SELF',
            'Không thể tự khóa tài khoản của chính mình.',
          );
        }
        if (request.body.role && request.body.role !== 'admin') {
          throw new AppError(
            400,
            'CANNOT_MODIFY_SELF',
            'Không thể tự hạ quyền tài khoản của chính mình.',
          );
        }
      }

      const patch: Partial<typeof users.$inferInsert> = {};
      const changes: Record<string, unknown> = {};

      if (request.body.displayName !== undefined) {
        patch.displayName = request.body.displayName || null;
        changes.displayName = patch.displayName;
      }
      if (request.body.cohort !== undefined) {
        patch.cohort = request.body.cohort || null;
        changes.cohort = patch.cohort;
      }
      if (request.body.role !== undefined && request.body.role !== target.role) {
        patch.role = request.body.role;
        changes.role = { from: target.role, to: request.body.role };
      }
      if (request.body.status !== undefined && request.body.status !== target.status) {
        patch.status = request.body.status;
        changes.status = { from: target.status, to: request.body.status };
        if (request.body.status === 'active') {
          patch.failedLogins = 0;
          patch.lockedUntil = null;
        }
      }
      if (request.body.expiresAt !== undefined) {
        patch.expiresAt = request.body.expiresAt ? new Date(request.body.expiresAt) : null;
        changes.expiresAt = request.body.expiresAt;
      }

      let updated = target;
      if (Object.keys(patch).length > 0) {
        const rows = await db
          .update(users)
          .set(patch)
          .where(eq(users.id, target.id))
          .returning();
        if (rows[0]) updated = rows[0];

        if (patch.status === 'locked') {
          await revokeAllUserSessions(db, target.id);
        }

        const action =
          patch.status === 'locked'
            ? 'lock_user'
            : patch.status === 'active'
              ? 'unlock_user'
              : patch.role
                ? 'role_change'
                : 'update_user';

        await writeAuditLog(db, {
          actorId: actor.id,
          action,
          targetUserId: target.id,
          meta: changes,
        });
      }

      return toAdminUser(updated);
    },
  );

  r.post(
    '/api/admin/users/:id/reset-password',
    {
      schema: {
        params: z.object({ id: z.string().min(1) }),
        response: { 200: CreateUserResponse },
      },
    },
    async (request, reply) => {
      const { user: actor } = await authenticateRequest(db, request, reply);
      assertPasswordChanged(request);
      assertRole(request, ['admin', 'ta']);

      const [target] = await db
        .select()
        .from(users)
        .where(eq(users.id, request.params.id))
        .limit(1);

      if (!target || target.status === 'deleted') {
        throw new AppError(404, 'USER_NOT_FOUND', 'Không tìm thấy tài khoản.');
      }

      if (actor.role === 'ta' && target.role !== 'student') {
        throw new AppError(
          403,
          'FORBIDDEN',
          'Trợ giảng chỉ được cấp lại mật khẩu cho sinh viên.',
        );
      }

      const tempPassword = generateTempPassword(10);
      const passwordHash = await hashPassword(tempPassword);
      const now = new Date();

      const [updated] = await db
        .update(users)
        .set({
          passwordHash,
          mustChangePassword: true,
          tempPasswordExpiresAt: new Date(now.getTime() + TEMP_PASSWORD_TTL_MS),
          failedLogins: 0,
          lockedUntil: null,
        })
        .where(eq(users.id, target.id))
        .returning();

      await revokeAllUserSessions(db, target.id);

      await writeAuditLog(db, {
        actorId: actor.id,
        action: 'reset_password',
        targetUserId: target.id,
        meta: { username: target.username },
      });

      return {
        user: toAdminUser(updated ?? target),
        tempPassword,
      };
    },
  );

  r.post(
    '/api/admin/users/:id/revoke-sessions',
    {
      schema: {
        params: z.object({ id: z.string().min(1) }),
        response: { 200: z.object({ ok: z.literal(true), revokedCount: z.number() }) },
      },
    },
    async (request, reply) => {
      const { user: actor } = await authenticateRequest(db, request, reply);
      assertPasswordChanged(request);
      assertRole(request, ['admin']);

      const [target] = await db
        .select()
        .from(users)
        .where(eq(users.id, request.params.id))
        .limit(1);

      if (!target) {
        throw new AppError(404, 'USER_NOT_FOUND', 'Không tìm thấy tài khoản.');
      }

      const revokedCount = await revokeAllUserSessions(db, target.id);

      await writeAuditLog(db, {
        actorId: actor.id,
        action: 'revoke_sessions',
        targetUserId: target.id,
        meta: { revokedCount },
      });

      return { ok: true as const, revokedCount };
    },
  );

  r.delete(
    '/api/admin/users/:id',
    {
      schema: {
        params: z.object({ id: z.string().min(1) }),
        response: { 200: z.object({ ok: z.literal(true) }) },
      },
    },
    async (request, reply) => {
      const { user: actor } = await authenticateRequest(db, request, reply);
      assertPasswordChanged(request);
      assertRole(request, ['admin']);

      const targetId = request.params.id;
      if (targetId === actor.id) {
        throw new AppError(
          400,
          'CANNOT_DELETE_SELF',
          'Không thể xóa tài khoản của chính mình.',
        );
      }

      const [target] = await db
        .select()
        .from(users)
        .where(eq(users.id, targetId))
        .limit(1);

      if (!target || target.status === 'deleted') {
        throw new AppError(404, 'USER_NOT_FOUND', 'Không tìm thấy tài khoản.');
      }

      await db
        .update(users)
        .set({ status: 'deleted', deletedAt: new Date() })
        .where(eq(users.id, target.id));

      await revokeAllUserSessions(db, target.id);

      await writeAuditLog(db, {
        actorId: actor.id,
        action: 'delete_user',
        targetUserId: target.id,
        meta: { username: target.username },
      });

      return { ok: true as const };
    },
  );

  r.get(
    '/api/admin/audit-log',
    {
      schema: {
        querystring: AuditLogQuery,
        response: { 200: z.array(AuditLogEntry) },
      },
    },
    async (request, reply) => {
      await authenticateRequest(db, request, reply);
      assertPasswordChanged(request);
      assertRole(request, ['admin']);

      const { limit, offset, action, targetUserId } = request.query;
      const rows = await db
        .select()
        .from(adminAuditLog)
        .orderBy(desc(adminAuditLog.createdAt));

      const filtered = rows
        .filter((row) => {
          if (action && row.action !== action) return false;
          if (targetUserId && row.targetUserId !== targetUserId) return false;
          return true;
        })
        .slice(offset, offset + limit);

      const userIds = new Set<string>();
      for (const row of filtered) {
        if (row.actorId) userIds.add(row.actorId);
        if (row.targetUserId) userIds.add(row.targetUserId);
      }

      const usernameMap = new Map<string, string>();
      if (userIds.size > 0) {
        const userRows = await db
          .select({ id: users.id, username: users.username })
          .from(users)
          .where(inArray(users.id, Array.from(userIds)));
        for (const u of userRows) {
          usernameMap.set(u.id, u.username);
        }
      }

      return filtered.map((row) => ({
        id: row.id,
        actorId: row.actorId,
        actorUsername: row.actorId ? (usernameMap.get(row.actorId) ?? null) : null,
        action: row.action,
        targetUserId: row.targetUserId,
        targetUsername: row.targetUserId
          ? (usernameMap.get(row.targetUserId) ?? null)
          : null,
        meta: row.meta,
        createdAt: row.createdAt.toISOString(),
      }));
    },
  );
}
