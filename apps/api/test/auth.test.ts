import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';

vi.mock('../src/grading.js', () => ({
  loadProblems: vi.fn(async () => []),
  grade: vi.fn(),
}));

import { buildApp } from '../src/app.js';
import { sessions, users } from '../src/db/schema.js';
import { hashSessionToken } from '../src/auth/session.js';
import { generateTempPassword } from '../src/auth/password.js';
import { CSRF_HEADERS, MOCK_PROBLEMS, loginAs, seedUser } from './helpers.js';

describe('Auth, sessions, CSRF & security', () => {
  let app: FastifyInstance;

  beforeEach(async () => {
    app = await buildApp({ problems: MOCK_PROBLEMS });
  });

  afterEach(async () => {
    await app.close();
  });

  it('chặn mọi route bảo vệ khi chưa đăng nhập (401)', async () => {
    const routes = [
      { method: 'GET' as const, url: '/api/me' },
      { method: 'GET' as const, url: '/api/problems' },
      { method: 'GET' as const, url: '/api/problems/tong-chan' },
      { method: 'GET' as const, url: '/api/admin/users' },
    ];
    for (const r of routes) {
      const res = await app.inject(r);
      expect(res.statusCode).toBe(401);
      const body = res.json();
      expect(body.error.code).toBe('UNAUTHORIZED');
      expect(typeof body.error.message).toBe('string');
    }
  });

  it('yêu cầu header X-Requested-With: mlab cho mọi request không phải GET (CSRF)', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { username: 'sv01', password: 'Password123' },
    });
    expect(res.statusCode).toBe(403);
    expect(res.json().error.code).toBe('CSRF_REQUIRED');
  });

  it('đăng nhập không phân biệt hoa thường, lưu token dạng SHA-256, hỗ trợ remember', async () => {
    await seedUser(app, { username: 'sv25125053', password: 'Password123' });

    const { rawToken, setCookie, cookie } = await loginAs(
      app,
      'SV25125053',
      'Password123',
      true,
    );

    expect(setCookie).toContain('HttpOnly');
    expect(setCookie).toContain('SameSite=Lax');
    expect(setCookie).toContain('Max-Age=2592000');

    const dbSessions = await app.db.select().from(sessions);
    expect(dbSessions).toHaveLength(1);
    expect(dbSessions[0]!.tokenHash).toBe(hashSessionToken(rawToken));
    expect(dbSessions[0]!.tokenHash).not.toBe(rawToken);

    const meRes = await app.inject({
      method: 'GET',
      url: '/api/me',
      headers: { cookie },
    });
    expect(meRes.statusCode).toBe(200);
    expect(meRes.json().username).toBe('sv25125053');

    // remember = false -> session cookie không có Max-Age
    const nonRemember = await loginAs(app, 'sv25125053', 'Password123', false);
    expect(nonRemember.setCookie).not.toContain('Max-Age=');
  });

  it('khóa tài khoản 15 phút sau 5 lần nhập sai liên tiếp', async () => {
    await seedUser(app, { username: 'sv01', password: 'CorrectPassword1' });

    const attempts = await Promise.all(Array.from({ length: 5 }, () => app.inject({
      method: 'POST',
      url: '/api/auth/login',
      headers: CSRF_HEADERS,
      payload: { username: 'sv01', password: 'WrongPassword!' },
    })));
    for (const res of attempts) {
      expect(res.statusCode).toBe(401);
      expect(res.json().error.message).toBe('Tên đăng nhập hoặc mật khẩu không đúng.');
    }

    // Lần 6 dù đúng mật khẩu vẫn bị khóa tạm
    const lockedRes = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      headers: CSRF_HEADERS,
      payload: { username: 'sv01', password: 'CorrectPassword1' },
    });
    expect(lockedRes.statusCode).toBe(429);
    expect(lockedRes.json().error.code).toBe('ACCOUNT_TEMP_LOCKED');
  });

  it('tài khoản bị khóa trả đúng thông báo tiếng Việt', async () => {
    await seedUser(app, {
      username: 'lockeduser',
      password: 'Password123',
      status: 'locked',
    });

    const res = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      headers: CSRF_HEADERS,
      payload: { username: 'lockeduser', password: 'Password123' },
    });
    expect(res.statusCode).toBe(403);
    expect(res.json().error.message).toBe('Tài khoản đã bị khóa. Liên hệ quản trị viên.');
  });

  it('thu hồi phiên còn mở khi mật khẩu tạm hết hạn và cho phép đăng xuất lại', async () => {
    const userId = await seedUser(app, {
      username: 'temporary',
      password: 'TemporaryPassword1',
      mustChangePassword: true,
      tempPasswordExpiresAt: new Date(Date.now() + 60_000),
    });
    const { cookie } = await loginAs(app, 'temporary', 'TemporaryPassword1', true);
    await app.db.update(users)
      .set({ tempPasswordExpiresAt: new Date(Date.now() - 1_000) })
      .where(eq(users.id, userId));

    const me = await app.inject({ method: 'GET', url: '/api/me', headers: { cookie } });
    expect(me.statusCode).toBe(401);
    expect(me.headers['cache-control']).toBe('no-store');

    const logout = await app.inject({
      method: 'POST',
      url: '/api/auth/logout',
      headers: { ...CSRF_HEADERS, cookie },
    });
    expect(logout.statusCode).toBe(200);
    expect(logout.headers['set-cookie']).toContain('mlab_sid=;');
  });

  it('mật khẩu tạm quá hạn 7 ngày không thể đăng nhập', async () => {
    const expiredAt = new Date(Date.now() - 60_000);
    await seedUser(app, {
      username: 'expiredtemp',
      password: 'TempPassword1',
      mustChangePassword: true,
      tempPasswordExpiresAt: expiredAt,
    });

    const res = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      headers: CSRF_HEADERS,
      payload: { username: 'expiredtemp', password: 'TempPassword1' },
    });
    expect(res.statusCode).toBe(403);
    expect(res.json().error.code).toBe('TEMP_PASSWORD_EXPIRED');
  });

  it('giới hạn 20 lần đăng nhập / 15 phút theo IP', async () => {
    for (let i = 0; i < 20; i++) {
      const res = await app.inject({
        method: 'POST',
        url: '/api/auth/login',
        headers: CSRF_HEADERS,
        remoteAddress: '10.0.0.42',
        payload: { username: `ghost${i}`, password: 'Password123' },
      });
      expect(res.statusCode).toBe(401);
    }

    const blocked = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      headers: CSRF_HEADERS,
      remoteAddress: '10.0.0.42',
      payload: { username: 'ghost21', password: 'Password123' },
    });
    expect(blocked.statusCode).toBe(429);
    expect(blocked.json().error.code).toBe('RATE_LIMITED');
  });

  it('mustChangePassword=true chặn route ngoài /api/auth/* và /api/me; đổi mật khẩu thu hồi mọi phiên khác', async () => {
    await seedUser(app, {
      username: 'newbie',
      password: 'TempPassword1',
      mustChangePassword: true,
      tempPasswordExpiresAt: new Date(Date.now() + 7 * 24 * 3600 * 1000),
    });

    const s1 = await loginAs(app, 'newbie', 'TempPassword1');
    const s2 = await loginAs(app, 'newbie', 'TempPassword1');

    // /api/me vẫn cho phép
    const meRes = await app.inject({
      method: 'GET',
      url: '/api/me',
      headers: { cookie: s1.cookie },
    });
    expect(meRes.statusCode).toBe(200);
    expect(meRes.json().mustChangePassword).toBe(true);

    // /api/problems bị chặn 403 MUST_CHANGE_PASSWORD
    const probBlocked = await app.inject({
      method: 'GET',
      url: '/api/problems',
      headers: { cookie: s1.cookie },
    });
    expect(probBlocked.statusCode).toBe(403);
    expect(probBlocked.json().error.code).toBe('MUST_CHANGE_PASSWORD');

    // Đổi mật khẩu trùng mật khẩu cũ -> 400
    const sameRes = await app.inject({
      method: 'POST',
      url: '/api/auth/change-password',
      headers: { ...CSRF_HEADERS, cookie: s1.cookie },
      payload: { oldPassword: 'TempPassword1', newPassword: 'TempPassword1' },
    });
    expect(sameRes.statusCode).toBe(400);
    expect(sameRes.json().error.code).toBe('SAME_PASSWORD');

    // Đổi mật khẩu thành công trên phiên s1
    const changeRes = await app.inject({
      method: 'POST',
      url: '/api/auth/change-password',
      headers: { ...CSRF_HEADERS, cookie: s1.cookie },
      payload: { oldPassword: 'TempPassword1', newPassword: 'NewStrongPass99' },
    });
    expect(changeRes.statusCode).toBe(200);

    // Phiên s1 vẫn dùng được và vào được /api/problems
    const probOk = await app.inject({
      method: 'GET',
      url: '/api/problems',
      headers: { cookie: s1.cookie },
    });
    expect(probOk.statusCode).toBe(200);

    // Phiên s2 đã bị thu hồi!
    const s2Res = await app.inject({
      method: 'GET',
      url: '/api/me',
      headers: { cookie: s2.cookie },
    });
    expect(s2Res.statusCode).toBe(401);
  });

  it('xem danh sách phiên, thu hồi từng phiên và đăng xuất', async () => {
    await seedUser(app, { username: 'sv02', password: 'Password123' });

    const s1 = await loginAs(app, 'sv02', 'Password123');
    const s2 = await loginAs(app, 'sv02', 'Password123');

    const listRes = await app.inject({
      method: 'GET',
      url: '/api/auth/sessions',
      headers: { cookie: s1.cookie },
    });
    expect(listRes.statusCode).toBe(200);
    const list = listRes.json() as Array<{ id: string; current: boolean }>;
    expect(list).toHaveLength(2);
    const other = list.find((s) => !s.current)!;
    expect(other).toBeDefined();

    // Thu hồi phiên s2 từ s1
    const delRes = await app.inject({
      method: 'DELETE',
      url: `/api/auth/sessions/${other.id}`,
      headers: { ...CSRF_HEADERS, cookie: s1.cookie },
    });
    expect(delRes.statusCode).toBe(200);

    // s2 không còn hợp lệ
    const s2Check = await app.inject({
      method: 'GET',
      url: '/api/me',
      headers: { cookie: s2.cookie },
    });
    expect(s2Check.statusCode).toBe(401);

    // Đăng xuất s1
    const logoutRes = await app.inject({
      method: 'POST',
      url: '/api/auth/logout',
      headers: { ...CSRF_HEADERS, cookie: s1.cookie },
    });
    expect(logoutRes.statusCode).toBe(200);

    const remaining = await app.db
      .select()
      .from(sessions)
      .where(eq(sessions.tokenHash, hashSessionToken(s1.rawToken)));
    expect(remaining).toHaveLength(0);
  });

  it('mật khẩu tạm luôn dài 10 ký tự và không chứa ký tự dễ nhầm 0 O l 1 I', () => {
    for (let i = 0; i < 200; i++) {
      const pw = generateTempPassword();
      expect(pw).toHaveLength(10);
      expect(pw).not.toMatch(/[0Ol1I]/);
    }
  });

  it('PATCH /api/me cập nhật tên hiển thị & ngày thi; lỗi 400/404 đúng dạng { error: { code, message } } và OpenAPI sinh được', async () => {
    await seedUser(app, { username: 'sv03', password: 'Password123' });
    const { cookie } = await loginAs(app, 'sv03', 'Password123');

    const patchRes = await app.inject({
      method: 'PATCH',
      url: '/api/me',
      headers: { ...CSRF_HEADERS, cookie },
      payload: { displayName: 'Trần Quốc Huy', examDate: '2026-12-20' },
    });
    expect(patchRes.statusCode).toBe(200);
    expect(patchRes.json().displayName).toBe('Trần Quốc Huy');
    expect(patchRes.json().examDate).toBe('2026-12-20');

    const badValidation = await app.inject({
      method: 'PATCH',
      url: '/api/me',
      headers: { ...CSRF_HEADERS, cookie },
      payload: { examDate: '20-12-2026' },
    });
    expect(badValidation.statusCode).toBe(400);
    expect(badValidation.json().error.code).toBe('VALIDATION_ERROR');

    const notFound = await app.inject({
      method: 'GET',
      url: '/api/does-not-exist',
      headers: { cookie },
    });
    expect(notFound.statusCode).toBe(404);
    expect(notFound.json().error.code).toBe('NOT_FOUND');

    await app.ready();
    const doc = app.swagger();
    expect(doc.paths?.['/api/auth/login']).toBeDefined();
    expect(doc.paths?.['/api/submissions']).toBeDefined();
  });
});
