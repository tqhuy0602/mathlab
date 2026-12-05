import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { FastifyInstance } from 'fastify';

vi.mock('../src/grading.js', () => ({
  loadProblems: vi.fn(async () => []),
  grade: vi.fn(),
}));

import { buildApp } from '../src/app.js';
import { CSRF_HEADERS, MOCK_PROBLEMS, loginAs, seedUser } from './helpers.js';

describe('Problems, hints, solution visibility & drafts', () => {
  let app: FastifyInstance;
  let cookie: string;

  beforeEach(async () => {
    app = await buildApp({ problems: MOCK_PROBLEMS });
    await seedUser(app, { username: 'sv01', password: 'Password123' });
    cookie = (await loginAs(app, 'sv01', 'Password123')).cookie;
  });

  afterEach(async () => {
    await app.close();
  });

  it('danh sách bài hỗ trợ lọc theo chủ đề, độ khó, từ khóa và sắp xếp; không rò lời giải/test ẩn', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/problems',
      headers: { cookie },
    });
    expect(res.statusCode).toBe(200);
    const raw = res.body;
    expect(raw).not.toContain('SECRET_SOLUTION_UCLN_MARKER');
    expect(raw).not.toContain('99991');

    const body = res.json();
    expect(body.total).toBe(3);
    expect(body.progress).toEqual({
      solved: 0,
      total: 3,
      byLevel: { 1: [0, 1], 2: [0, 1], 3: [0, 1] },
    });

    // Lọc theo topic nhiều giá trị
    const filtered = await app.inject({
      method: 'GET',
      url: '/api/problems?topic=loop,func&level=2',
      headers: { cookie },
    });
    expect(filtered.statusCode).toBe(200);
    expect(filtered.json().items.map((p: { slug: string }) => p.slug)).toEqual(['ucln']);
    // Progress vẫn tính trên toàn bộ ngân hàng bài
    expect(filtered.json().progress.total).toBe(3);

    // Tìm kiếm theo từ khóa
    const search = await app.inject({
      method: 'GET',
      url: '/api/problems?q=Euclid',
      headers: { cookie },
    });
    expect(search.json().items).toHaveLength(1);
    expect(search.json().items[0].slug).toBe('ucln');
  });

  it('chi tiết bài không rò lời giải, test ẩn hay nội dung gợi ý chưa mở', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/problems/ucln',
      headers: { cookie },
    });
    expect(res.statusCode).toBe(200);
    expect(res.body).not.toContain('SECRET_SOLUTION_UCLN_MARKER');
    expect(res.body).not.toContain('99991');

    const detail = res.json();
    expect(detail.solutionSeen).toBe(false);
    expect(detail.solutionMd).toBeUndefined();
    expect(detail.functionFiles).toEqual(['ucln.m']);
    expect(detail.starterFiles).toEqual({ 'ucln.m': 'function d = ucln(a, b)\nd = 0;\nend\n' });
    expect(detail.prevSlug).toBe('tong-chan');
    expect(detail.nextSlug).toBe('nhap-n');
    expect(detail.hints).toHaveLength(3);
    for (const h of detail.hints) {
      expect(h.unlocked).toBe(false);
      expect(h.body).toBeUndefined();
    }
    expect(detail.publicChecks).toHaveLength(2);
    expect(detail.publicChecks[0].cases).toBeUndefined();
  });

  it('mở gợi ý phải đúng thứ tự 1 -> 2 -> 3', async () => {
    // Mở gợi ý 2 trước 1 -> 400
    const bad = await app.inject({
      method: 'POST',
      url: '/api/problems/tong-chan/hints/2',
      headers: { ...CSRF_HEADERS, cookie },
    });
    expect(bad.statusCode).toBe(400);
    expect(bad.json().error.code).toBe('HINT_ORDER_REQUIRED');

    // Mở gợi ý 1 -> OK
    const h1 = await app.inject({
      method: 'POST',
      url: '/api/problems/tong-chan/hints/1',
      headers: { ...CSRF_HEADERS, cookie },
    });
    expect(h1.statusCode).toBe(200);
    expect(h1.json().unlocked).toBe(true);
    expect(h1.json().body).toContain('2 đến 98');

    // Mở gợi ý 2 -> OK
    const h2 = await app.inject({
      method: 'POST',
      url: '/api/problems/tong-chan/hints/2',
      headers: { ...CSRF_HEADERS, cookie },
    });
    expect(h2.statusCode).toBe(200);
    expect(h2.json().body).toContain('for k = 2:2:98');

    // Chi tiết bài chỉ hiện body của gợi ý 1 và 2, ẩn gợi ý 3
    const detail = (
      await app.inject({
        method: 'GET',
        url: '/api/problems/tong-chan',
        headers: { cookie },
      })
    ).json();
    expect(detail.hints[0].unlocked).toBe(true);
    expect(detail.hints[0].body).toBeDefined();
    expect(detail.hints[1].unlocked).toBe(true);
    expect(detail.hints[1].body).toBeDefined();
    expect(detail.hints[2].unlocked).toBe(false);
    expect(detail.hints[2].body).toBeUndefined();
  });

  it('mở lời giải qua POST /solution mới trả solutionMd và lưu solutionSeen', async () => {
    const unlock = await app.inject({
      method: 'POST',
      url: '/api/problems/ucln/solution',
      headers: { ...CSRF_HEADERS, cookie },
    });
    expect(unlock.statusCode).toBe(200);
    expect(unlock.json().solutionSeen).toBe(true);
    expect(unlock.json().solutionMd).toContain('SECRET_SOLUTION_UCLN_MARKER');

    const detail = (
      await app.inject({
        method: 'GET',
        url: '/api/problems/ucln',
        headers: { cookie },
      })
    ).json();
    expect(detail.solutionSeen).toBe(true);
    expect(detail.solutionMd).toContain('SECRET_SOLUTION_UCLN_MARKER');
  });

  it('lưu và đọc nháp bài tập (code + files)', async () => {
    const initial = await app.inject({
      method: 'GET',
      url: '/api/problems/ucln/draft',
      headers: { cookie },
    });
    expect(initial.statusCode).toBe(200);
    expect(initial.json().code).toBe('d = ucln(12, 18)\n');
    expect(initial.json().files['ucln.m']).toContain('function d = ucln');

    const put = await app.inject({
      method: 'PUT',
      url: '/api/problems/ucln/draft',
      headers: { ...CSRF_HEADERS, cookie },
      payload: {
        code: 'd = ucln(24, 36);',
        files: { 'ucln.m': 'function d = ucln(a, b)\nd = a;\nend' },
      },
    });
    expect(put.statusCode).toBe(200);

    const fetched = await app.inject({
      method: 'GET',
      url: '/api/problems/ucln/draft',
      headers: { cookie },
    });
    expect(fetched.json()).toEqual({
      code: 'd = ucln(24, 36);',
      files: { 'ucln.m': 'function d = ucln(a, b)\nd = a;\nend' },
    });
  });
});
