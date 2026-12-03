import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { FastifyInstance } from 'fastify';

vi.mock('../src/grading.js', () => ({
  loadProblems: vi.fn(async () => []),
  grade: vi.fn(),
}));

import { buildApp } from '../src/app.js';
import { CSRF_HEADERS, MOCK_PROBLEMS, loginAs, seedUser } from './helpers.js';

describe('Chuẩn hóa response lỗi Fastify { error: { code, message } }', () => {
  let app: FastifyInstance;
  let cookie: string;

  beforeEach(async () => {
    app = await buildApp({ problems: MOCK_PROBLEMS, bodyLimit: 512 });
    await seedUser(app, { username: 'sv01', password: 'Password123' });
    cookie = (await loginAs(app, 'sv01', 'Password123')).cookie;
  });

  afterEach(async () => {
    await app.close();
  });

  function assertVietnameseApiError(body: unknown, expectedCode: string): string {
    expect(body).toEqual({
      error: {
        code: expectedCode,
        message: expect.any(String),
      },
    });
    const parsed = body as { error: { code: string; message: string }; statusCode?: unknown };
    expect(parsed.statusCode).toBeUndefined();
    expect(parsed.error.message.length).toBeGreaterThan(0);
    return parsed.error.message;
  }

  it('JSON body hỏng trả 400 BAD_JSON tiếng Việt', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      headers: { ...CSRF_HEADERS, 'content-type': 'application/json' },
      payload: '{"username": "sv01", broken',
    });
    expect(res.statusCode).toBe(400);
    const msg = assertVietnameseApiError(res.json(), 'BAD_JSON');
    expect(msg).toBe('Dữ liệu gửi lên không phải JSON hợp lệ.');
  });

  it('JSON body rỗng trả 400 BAD_JSON tiếng Việt', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      headers: { ...CSRF_HEADERS, 'content-type': 'application/json' },
      payload: '',
    });
    expect(res.statusCode).toBe(400);
    assertVietnameseApiError(res.json(), 'BAD_JSON');
  });

  it('lỗi validate Zod trả 400 VALIDATION_ERROR kèm tên trường tiếng Việt', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/auth/change-password',
      headers: { ...CSRF_HEADERS, cookie },
      payload: { oldPassword: 'Password123', newPassword: '123' },
    });
    expect(res.statusCode).toBe(400);
    const msg = assertVietnameseApiError(res.json(), 'VALIDATION_ERROR');
    expect(msg).toContain('Dữ liệu gửi lên không hợp lệ');
    expect(msg).toContain('newPassword');
  });

  it('route không tồn tại trả 404 NOT_FOUND tiếng Việt', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/khong-ton-tai',
      headers: { cookie },
    });
    expect(res.statusCode).toBe(404);
    const msg = assertVietnameseApiError(res.json(), 'NOT_FOUND');
    expect(msg).toBe('Không tìm thấy địa chỉ yêu cầu.');
  });

  it('body quá lớn trả 413 BODY_TOO_LARGE tiếng Việt', async () => {
    const res = await app.inject({
      method: 'PUT',
      url: '/api/problems/tong-chan/draft',
      headers: { ...CSRF_HEADERS, cookie, 'content-type': 'application/json' },
      payload: JSON.stringify({ code: 'a'.repeat(1024), files: {} }),
    });
    expect(res.statusCode).toBe(413);
    assertVietnameseApiError(res.json(), 'BODY_TOO_LARGE');
  });

  it('Content-Type không hỗ trợ trả 415 UNSUPPORTED_MEDIA_TYPE tiếng Việt', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      headers: { ...CSRF_HEADERS, 'content-type': 'application/xml' },
      payload: '<xml/>',
    });
    expect(res.statusCode).toBe(415);
    assertVietnameseApiError(res.json(), 'UNSUPPORTED_MEDIA_TYPE');
  });

  it('vượt rate limit trả 429 RATE_LIMITED kèm số giây thử lại', async () => {
    for (let i = 0; i < 20; i++) {
      await app.inject({
        method: 'POST',
        url: '/api/auth/login',
        headers: CSRF_HEADERS,
        remoteAddress: '10.99.0.1',
        payload: { username: `noone_${i}`, password: 'Password123' },
      });
    }
    const blocked = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      headers: CSRF_HEADERS,
      remoteAddress: '10.99.0.1',
      payload: { username: 'noone_21', password: 'Password123' },
    });
    expect(blocked.statusCode).toBe(429);
    const msg = assertVietnameseApiError(blocked.json(), 'RATE_LIMITED');
    expect(msg).toMatch(/Bạn thao tác quá nhanh\. Thử lại sau \d+ giây\./);
  });
});
