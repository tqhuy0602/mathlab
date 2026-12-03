import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { FastifyInstance } from 'fastify';

vi.mock('../src/grading.js', () => ({
  loadProblems: vi.fn(async () => []),
  grade: vi.fn(),
}));

import { buildApp } from '../src/app.js';
import { CSRF_HEADERS, MOCK_PROBLEMS, loginAs, seedUser } from './helpers.js';

describe('Admin user management, CSV import, RBAC & audit log', () => {
  let app: FastifyInstance;
  let adminCookie: string;
  let adminId: string;

  beforeEach(async () => {
    app = await buildApp({ problems: MOCK_PROBLEMS });
    adminId = await seedUser(app, {
      username: 'admin',
      password: 'AdminPassword1',
      role: 'admin',
      displayName: 'Quản trị',
    });
    adminCookie = (await loginAs(app, 'admin', 'AdminPassword1')).cookie;
  });

  afterEach(async () => {
    await app.close();
  });

  it('phân quyền: student bị chặn 403; ta chỉ được reset mật khẩu cho student', async () => {
    const studentId = await seedUser(app, {
      username: 'sv01',
      password: 'Password123',
      role: 'student',
    });
    await seedUser(app, {
      username: 'ta01',
      password: 'Password123',
      role: 'ta',
    });

    const svCookie = (await loginAs(app, 'sv01', 'Password123')).cookie;
    const taCookie = (await loginAs(app, 'ta01', 'Password123')).cookie;

    // student bị chặn hoàn toàn
    expect(
      (
        await app.inject({
          method: 'GET',
          url: '/api/admin/users',
          headers: { cookie: svCookie },
        })
      ).statusCode,
    ).toBe(403);

    // ta bị chặn tạo tài khoản
    expect(
      (
        await app.inject({
          method: 'POST',
          url: '/api/admin/users',
          headers: { ...CSRF_HEADERS, cookie: taCookie },
          payload: { username: 'sv_new' },
        })
      ).statusCode,
    ).toBe(403);

    // ta không được reset mật khẩu admin
    expect(
      (
        await app.inject({
          method: 'POST',
          url: `/api/admin/users/${adminId}/reset-password`,
          headers: { ...CSRF_HEADERS, cookie: taCookie },
        })
      ).statusCode,
    ).toBe(403);

    // ta ĐƯỢC reset mật khẩu student
    const resetRes = await app.inject({
      method: 'POST',
      url: `/api/admin/users/${studentId}/reset-password`,
      headers: { ...CSRF_HEADERS, cookie: taCookie },
    });
    expect(resetRes.statusCode).toBe(200);
    const { tempPassword } = resetRes.json();
    expect(tempPassword).toHaveLength(10);
    expect(tempPassword).not.toMatch(/[0Ol1I]/);
  });

  it('cấp tài khoản đơn lẻ, đăng nhập bằng mật khẩu tạm, lọc danh sách, khóa, thu hồi phiên, xóa mềm và audit log', async () => {
    const created = await app.inject({
      method: 'POST',
      url: '/api/admin/users',
      headers: { ...CSRF_HEADERS, cookie: adminCookie },
      payload: {
        username: '25125101',
        displayName: 'Nguyễn Văn A',
        cohort: 'MTH-01',
        role: 'student',
      },
    });
    expect(created.statusCode).toBe(201);
    const { user, tempPassword } = created.json();
    expect(user.username).toBe('25125101');
    expect(user.mustChangePassword).toBe(true);
    expect(tempPassword).toHaveLength(10);
    expect(tempPassword).not.toMatch(/[0Ol1I]/);

    // Trùng username -> 409
    const dup = await app.inject({
      method: 'POST',
      url: '/api/admin/users',
      headers: { ...CSRF_HEADERS, cookie: adminCookie },
      payload: { username: '25125101' },
    });
    expect(dup.statusCode).toBe(409);

    // Sinh viên đăng nhập được bằng mật khẩu tạm
    const svSession = await loginAs(app, '25125101', tempPassword);

    // Lọc danh sách theo cohort
    const listRes = await app.inject({
      method: 'GET',
      url: '/api/admin/users?cohort=MTH-01&q=Nguyễn',
      headers: { cookie: adminCookie },
    });
    expect(listRes.statusCode).toBe(200);
    expect(listRes.json()).toHaveLength(1);

    // Thu hồi phiên
    const revokeRes = await app.inject({
      method: 'POST',
      url: `/api/admin/users/${user.id}/revoke-sessions`,
      headers: { ...CSRF_HEADERS, cookie: adminCookie },
    });
    expect(revokeRes.statusCode).toBe(200);
    expect(revokeRes.json().revokedCount).toBe(1);

    expect(
      (
        await app.inject({
          method: 'GET',
          url: '/api/me',
          headers: { cookie: svSession.cookie },
        })
      ).statusCode,
    ).toBe(401);

    // Khóa tài khoản
    const lockRes = await app.inject({
      method: 'PATCH',
      url: `/api/admin/users/${user.id}`,
      headers: { ...CSRF_HEADERS, cookie: adminCookie },
      payload: { status: 'locked' },
    });
    expect(lockRes.statusCode).toBe(200);
    expect(lockRes.json().status).toBe('locked');

    // Xóa mềm
    const delRes = await app.inject({
      method: 'DELETE',
      url: `/api/admin/users/${user.id}`,
      headers: { ...CSRF_HEADERS, cookie: adminCookie },
    });
    expect(delRes.statusCode).toBe(200);

    // Nhật ký quản trị ghi đủ các thao tác
    const logs = (
      await app.inject({
        method: 'GET',
        url: '/api/admin/audit-log',
        headers: { cookie: adminCookie },
      })
    ).json() as Array<{ action: string; actorUsername: string; targetUsername: string }>;
    const actions = logs.map((l) => l.action);
    expect(actions).toContain('create_user');
    expect(actions).toContain('revoke_sessions');
    expect(actions).toContain('lock_user');
    expect(actions).toContain('delete_user');
    expect(logs[0]!.actorUsername).toBe('admin');
  });

  it('nhập CSV: xem trước báo lỗi/trùng, commit tạo tài khoản và trả CSV username,temp_password', async () => {
    await seedUser(app, { username: 'existing01', password: 'Password123' });

    const csvInput = [
      'username,display_name,cohort,role',
      'sv_a,Trần A,MTH-01,student',
      'sv_b,Lê B,MTH-01,ta',
      'sv_a,Trùng trong CSV,MTH-01,student',
      'existing01,Đã tồn tại,MTH-01,student',
      'bad user!,Tên lỗi,MTH-01,student',
      'sv_badrole,Vai trò lỗi,MTH-01,superadmin',
    ].join('\n');

    // Bước xem trước (Content-Type: text/csv)
    const previewRes = await app.inject({
      method: 'POST',
      url: '/api/admin/users/import',
      headers: { ...CSRF_HEADERS, cookie: adminCookie, 'content-type': 'text/csv' },
      payload: csvInput,
    });
    expect(previewRes.statusCode).toBe(200);
    const rows = previewRes.json() as Array<{
      line: number;
      username: string;
      role: string;
      error: string | null;
    }>;
    expect(rows).toHaveLength(6);
    expect(rows[0]!.error).toBeNull();
    expect(rows[1]!.error).toBeNull();
    expect(rows[1]!.role).toBe('ta');
    expect(rows[2]!.error).toContain('trùng');
    expect(rows[3]!.error).toContain('tồn tại');
    expect(rows[4]!.error).toContain('Tên đăng nhập');
    expect(rows[5]!.error).toContain('Vai trò');

    // Bước commit -> tạo 2 dòng hợp lệ và trả CSV mật khẩu tạm
    const commitRes = await app.inject({
      method: 'POST',
      url: '/api/admin/users/import/commit',
      headers: { ...CSRF_HEADERS, cookie: adminCookie, 'content-type': 'text/csv' },
      payload: csvInput,
    });
    expect(commitRes.statusCode).toBe(200);
    expect(commitRes.headers['content-type']).toContain('text/csv');

    const lines = commitRes.body.trim().split('\n');
    expect(lines[0]).toBe('username,temp_password');
    expect(lines).toHaveLength(3);

    const [u1, p1] = lines[1]!.split(',');
    const [u2, p2] = lines[2]!.split(',');
    expect(u1).toBe('sv_a');
    expect(u2).toBe('sv_b');
    expect(p1).toHaveLength(10);
    expect(p2).toHaveLength(10);

    // Tài khoản vừa nhập đăng nhập được ngay bằng mật khẩu tạm và buộc đổi mật khẩu
    const loginRes = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      headers: CSRF_HEADERS,
      payload: { username: u1, password: p1 },
    });
    expect(loginRes.statusCode).toBe(200);
    expect(loginRes.json().mustChangePassword).toBe(true);
  });
});
