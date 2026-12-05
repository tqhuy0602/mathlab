import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';

const mockGrade = vi.fn();

vi.mock('../src/grading.js', () => ({
  loadProblems: vi.fn(async () => []),
  grade: (...args: unknown[]) => mockGrade(...args),
}));

import { buildApp } from '../src/app.js';
import { problemProgress, submissions, xpEvents } from '../src/db/schema.js';
import {
  CSRF_HEADERS,
  MOCK_PROBLEMS,
  loginAs,
  makeAcceptedGradeResult,
  makePartialGradeResult,
  seedUser,
} from './helpers.js';

describe('Submissions, XP calculation & rate limiting', () => {
  let app: FastifyInstance;
  let cookie: string;

  beforeEach(async () => {
    mockGrade.mockReset();
    app = await buildApp({ problems: MOCK_PROBLEMS });
    await seedUser(app, { username: 'sv01', password: 'Password123' });
    cookie = (await loginAs(app, 'sv01', 'Password123')).cookie;
  });

  afterEach(async () => {
    await app.close();
  });

  it('nộp lời giải đúng đạt accepted + cộng XP lần đầu, nộp lại không cộng XP', async () => {
    mockGrade.mockReturnValue(makeAcceptedGradeResult());

    const first = await app.inject({
      method: 'POST',
      url: '/api/submissions',
      headers: { ...CSRF_HEADERS, cookie },
      payload: { slug: 'tong-chan', code: 'S = 0; for k = 2:2:98; S = S + k; end', files: {} },
    });
    expect(first.statusCode).toBe(201);
    const sub1 = first.json();
    expect(sub1.status).toBe('done');
    expect(sub1.result.verdict).toBe('accepted');
    expect(sub1.xpAwarded).toBe(10); // level 1 = 10 XP

    // GET /api/me có XP = 10 và streak = 1
    const me1 = (
      await app.inject({ method: 'GET', url: '/api/me', headers: { cookie } })
    ).json();
    expect(me1.xp).toBe(10);
    expect(me1.streak).toBe(1);

    // Sau khi giải đúng, GET /api/problems/:slug cho phép xem lời giải và status=solved
    const detail = (
      await app.inject({
        method: 'GET',
        url: '/api/problems/tong-chan',
        headers: { cookie },
      })
    ).json();
    expect(detail.status).toBe('solved');
    expect(detail.bestScore).toBe(10);
    expect(detail.acceptanceRate).toBe(100);
    expect(detail.solutionMd).toContain('Giải thích chi tiết');

    // Nộp lại lần 2 -> không cộng XP
    const second = await app.inject({
      method: 'POST',
      url: '/api/submissions',
      headers: { ...CSRF_HEADERS, cookie },
      payload: { slug: 'tong-chan', code: 'S = 0; for k = 2:2:98; S = S + k; end', files: {} },
    });
    expect(second.statusCode).toBe(201);
    expect(second.json().xpAwarded).toBe(0);

    const me2 = (
      await app.inject({ method: 'GET', url: '/api/me', headers: { cookie } })
    ).json();
    expect(me2.xp).toBe(10);

    // Lịch sử nộp bài và chi tiết lần nộp
    const history = (
      await app.inject({
        method: 'GET',
        url: '/api/problems/tong-chan/submissions',
        headers: { cookie },
      })
    ).json();
    expect(history).toHaveLength(2);
    expect(history[0].verdict).toBe('accepted');

    const fetched = await app.inject({
      method: 'GET',
      url: `/api/submissions/${sub1.id}`,
      headers: { cookie },
    });
    expect(fetched.statusCode).toBe(200);
    expect(fetched.json().id).toBe(sub1.id);
  });

  it('mở gợi ý trừ 20% XP mỗi nấc; đã xem lời giải thì không cộng XP', async () => {
    mockGrade.mockReturnValue(makeAcceptedGradeResult());

    // Mở 2 gợi ý cho bài level 2 (20 XP * 0.6 = 12 XP)
    await app.inject({
      method: 'POST',
      url: '/api/problems/ucln/hints/1',
      headers: { ...CSRF_HEADERS, cookie },
    });
    await app.inject({
      method: 'POST',
      url: '/api/problems/ucln/hints/2',
      headers: { ...CSRF_HEADERS, cookie },
    });

    const subUcln = await app.inject({
      method: 'POST',
      url: '/api/submissions',
      headers: { ...CSRF_HEADERS, cookie },
      payload: { slug: 'ucln', code: 'd = ucln(12, 18)', files: { 'ucln.m': '...' } },
    });
    expect(subUcln.statusCode).toBe(201);
    expect(subUcln.json().xpAwarded).toBe(12);

    // Xem lời giải bài nhap-n trước khi nộp -> 0 XP
    await app.inject({
      method: 'POST',
      url: '/api/problems/nhap-n/solution',
      headers: { ...CSRF_HEADERS, cookie },
    });
    const subInput = await app.inject({
      method: 'POST',
      url: '/api/submissions',
      headers: { ...CSRF_HEADERS, cookie },
      payload: { slug: 'nhap-n', code: 'n=input("n="); S=sum(1:n);', files: {} },
    });
    expect(subInput.statusCode).toBe(201);
    expect(subInput.json().xpAwarded).toBe(0);
  });

  it('nộp sai ghi nhận attempted và không cho người khác xem bài nộp của mình', async () => {
    mockGrade.mockReturnValue(makePartialGradeResult(4));

    const res = await app.inject({
      method: 'POST',
      url: '/api/submissions',
      headers: { ...CSRF_HEADERS, cookie },
      payload: { slug: 'tong-chan', code: 'S = 0;', files: {} },
    });
    expect(res.statusCode).toBe(201);
    expect(res.json().xpAwarded).toBe(0);
    const subId = res.json().id as string;

    const detail = (
      await app.inject({
        method: 'GET',
        url: '/api/problems/tong-chan',
        headers: { cookie },
      })
    ).json();
    expect(detail.status).toBe('attempted');
    expect(detail.bestScore).toBe(4);
    expect(detail.acceptanceRate).toBe(0);

    // Sinh viên khác không xem được bài nộp này
    await seedUser(app, { username: 'sv02', password: 'Password123' });
    const otherCookie = (await loginAs(app, 'sv02', 'Password123')).cookie;
    const forbidden = await app.inject({
      method: 'GET',
      url: `/api/submissions/${subId}`,
      headers: { cookie: otherCookie },
    });
    expect(forbidden.statusCode).toBe(404);
  });

  it('giới hạn 10 lần nộp / phút / người dùng', async () => {
    mockGrade.mockReturnValue(makePartialGradeResult(2));

    for (let i = 0; i < 10; i++) {
      const res = await app.inject({
        method: 'POST',
        url: '/api/submissions',
        headers: { ...CSRF_HEADERS, cookie },
        payload: { slug: 'tong-chan', code: `S = ${i};`, files: {} },
      });
      expect(res.statusCode).toBe(201);
    }

    const blocked = await app.inject({
      method: 'POST',
      url: '/api/submissions',
      headers: { ...CSRF_HEADERS, cookie },
      payload: { slug: 'tong-chan', code: 'S = 99;', files: {} },
    });
    expect(blocked.statusCode).toBe(429);
    expect(blocked.json().error.code).toBe('RATE_LIMITED');
    expect(blocked.json().error.message).toMatch(/Thử lại sau \d+ giây/);
  });

  it('gửi 2 request nộp đúng đồng thời (Promise.all) chỉ cộng XP đúng 1 lần', async () => {
    mockGrade.mockImplementation(async () => {
      await new Promise((r) => setTimeout(r, 25));
      return makeAcceptedGradeResult();
    });

    const [r1, r2] = await Promise.all([
      app.inject({
        method: 'POST',
        url: '/api/submissions',
        headers: { ...CSRF_HEADERS, cookie },
        payload: { slug: 'tong-chan', code: 'S = 2450;', files: {} },
      }),
      app.inject({
        method: 'POST',
        url: '/api/submissions',
        headers: { ...CSRF_HEADERS, cookie },
        payload: { slug: 'tong-chan', code: 'S = 2450;', files: {} },
      }),
    ]);

    expect(r1.statusCode).toBe(201);
    expect(r2.statusCode).toBe(201);

    const b1 = r1.json();
    const b2 = r2.json();
    const awardedList = [b1.xpAwarded, b2.xpAwarded].sort((a, b) => a - b);
    expect(awardedList).toEqual([0, 10]);

    // Tổng XP chỉ cộng đúng 1 lần
    const me = (
      await app.inject({ method: 'GET', url: '/api/me', headers: { cookie } })
    ).json();
    expect(me.xp).toBe(10);

    // DB xp_events chỉ có đúng 1 dòng solve, submissions khớp xpAwarded, progress có 2 attempts
    const xpRows = await app.db.select().from(xpEvents);
    expect(xpRows).toHaveLength(1);
    expect(xpRows[0]!.amount).toBe(10);

    const subRows = await app.db
      .select()
      .from(submissions)
      .where(eq(submissions.problemSlug, 'tong-chan'));
    expect(subRows).toHaveLength(2);
    expect(subRows.map((s) => s.xpAwarded).sort((a, b) => a - b)).toEqual([0, 10]);

    const progRows = await app.db
      .select()
      .from(problemProgress)
      .where(eq(problemProgress.problemSlug, 'tong-chan'));
    expect(progRows).toHaveLength(1);
    expect(progRows[0]!.attempts).toBe(2);
  });

  it('từ chối tên file phụ không hợp lệ, quá 20 file và mã nguồn quá 20.000 ký tự bằng tiếng Việt', async () => {
    const badName = await app.inject({
      method: 'POST',
      url: '/api/submissions',
      headers: { ...CSRF_HEADERS, cookie },
      payload: { slug: 'tong-chan', code: 'S = 1;', files: { '../hack.txt': 'x = 1;' } },
    });
    expect(badName.statusCode).toBe(400);
    expect(badName.json().error.code).toBe('VALIDATION_ERROR');

    const tooManyFiles: Record<string, string> = {};
    for (let i = 0; i < 21; i++) tooManyFiles[`f${i}.m`] = 'x = 1;';
    const manyRes = await app.inject({
      method: 'POST',
      url: '/api/submissions',
      headers: { ...CSRF_HEADERS, cookie },
      payload: { slug: 'tong-chan', code: 'S = 1;', files: tooManyFiles },
    });
    expect(manyRes.statusCode).toBe(400);
    expect(manyRes.json().error.message).toContain('Tối đa 20 file hàm phụ');

    const tooLong = await app.inject({
      method: 'POST',
      url: '/api/submissions',
      headers: { ...CSRF_HEADERS, cookie },
      payload: { slug: 'tong-chan', code: 'a'.repeat(20001), files: {} },
    });
    expect(tooLong.statusCode).toBe(400);
    expect(tooLong.json().error.message).toContain('20000 ký tự');
    expect(tooLong.json().error.message).not.toMatch(/String must contain/);
  });

  it('ẩn system_error khỏi lịch sử bài nộp và giới hạn số bản ghi trả về bằng limit', async () => {
    mockGrade.mockReturnValueOnce({
      verdict: 'system_error',
      score: 0,
      maxScore: 10,
      checks: [],
      message: 'Lỗi hệ thống',
      errorTags: [],
      output: '',
      engineVersion: 'test',
      durationMs: 5,
    });
    await app.inject({
      method: 'POST',
      url: '/api/submissions',
      headers: { ...CSRF_HEADERS, cookie },
      payload: { slug: 'tong-chan', code: 'S = 1;', files: {} },
    });

    mockGrade.mockReturnValue(makePartialGradeResult(5));
    await app.inject({
      method: 'POST',
      url: '/api/submissions',
      headers: { ...CSRF_HEADERS, cookie },
      payload: { slug: 'tong-chan', code: 'S = 2;', files: {} },
    });
    await app.inject({
      method: 'POST',
      url: '/api/submissions',
      headers: { ...CSRF_HEADERS, cookie },
      payload: { slug: 'tong-chan', code: 'S = 3;', files: {} },
    });

    const historyAll = (
      await app.inject({
        method: 'GET',
        url: '/api/problems/tong-chan/submissions',
        headers: { cookie },
      })
    ).json();
    expect(historyAll).toHaveLength(2);
    expect(historyAll.every((s: { verdict: string }) => s.verdict !== 'system_error')).toBe(true);

    const historyLimited = (
      await app.inject({
        method: 'GET',
        url: '/api/problems/tong-chan/submissions?limit=1',
        headers: { cookie },
      })
    ).json();
    expect(historyLimited).toHaveLength(1);
  });

  it('chặn tài khoản miễn phí truy cập lịch sử bài nộp của bài Premium và không tốn rate limit cho 404', async () => {
    const premApp = await buildApp({
      problems: [
        ...MOCK_PROBLEMS,
        { ...MOCK_PROBLEMS[0]!, slug: 'bai-pro', number: 99, premium: true },
      ],
    });
    try {
      await seedUser(premApp, { username: 'free01', password: 'Password123' });
      const freeCookie = (await loginAs(premApp, 'free01', 'Password123')).cookie;

      const histRes = await premApp.inject({
        method: 'GET',
        url: '/api/problems/bai-pro/submissions',
        headers: { cookie: freeCookie },
      });
      expect(histRes.statusCode).toBe(403);
      expect(histRes.json().error.code).toBe('PREMIUM_REQUIRED');

      // 11 lần gọi slug không tồn tại không làm cạn rate limit nộp bài thật
      for (let i = 0; i < 11; i++) {
        const nf = await premApp.inject({
          method: 'POST',
          url: '/api/submissions',
          headers: { ...CSRF_HEADERS, cookie: freeCookie },
          payload: { slug: 'khong-ton-tai', code: 'x = 1;', files: {} },
        });
        expect(nf.statusCode).toBe(404);
      }

      mockGrade.mockReturnValue(makeAcceptedGradeResult());
      const valid = await premApp.inject({
        method: 'POST',
        url: '/api/submissions',
        headers: { ...CSRF_HEADERS, cookie: freeCookie },
        payload: { slug: 'tong-chan', code: 'S = 2450;', files: {} },
      });
      expect(valid.statusCode).toBe(201);
    } finally {
      await premApp.close();
    }
  });
});
