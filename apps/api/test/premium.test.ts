import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { FastifyInstance } from 'fastify';
import type { GradeResult } from '@mlab/schemas';
import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { examSessions, submissions, users, xpEvents } from '../src/db/schema.js';
import { addOneMonth } from '../src/auth/premium.js';

const mockGrade = vi.fn<() => Promise<GradeResult>>();

vi.mock('../src/grading.js', () => ({
  loadProblems: vi.fn(async () => []),
  grade: (...args: unknown[]) => mockGrade(...(args as [])),
}));

import { buildApp } from '../src/app.js';
import { CSRF_HEADERS, MOCK_PROBLEMS, loginAs, seedUser } from './helpers.js';

function acceptedResult(): GradeResult {
  return {
    verdict: 'accepted',
    score: 10,
    maxScore: 10,
    checks: [
      {
        id: 'value:S',
        kind: 'value',
        label: 'Biến S đúng',
        passed: true,
        score: 10,
        maxScore: 10,
        errorTags: [],
      },
    ],
    message: 'Đúng hoàn toàn.',
    errorTags: [],
    output: 'S = 2450',
    engineVersion: '0.1.0',
    durationMs: 12,
  };
}

describe('Premium tier, AI Tutor, Exam Simulation & Advanced Learning Analytics', () => {
  let app: FastifyInstance;
  let studentCookie: string;
  let adminCookie: string;
  let studentId: string;

  beforeEach(async () => {
    vi.stubEnv('AI_TUTOR_MODE', 'builtin');
    vi.stubEnv('GEMINI_API_KEY', '');
    vi.stubEnv('OPENAI_API_KEY', '');
    mockGrade.mockReset();
    mockGrade.mockResolvedValue(acceptedResult());

    app = await buildApp({ problems: MOCK_PROBLEMS });
    studentId = await seedUser(app, { username: 'sv_pro', password: 'Password123' });
    await seedUser(app, { username: 'admin_pro', password: 'Password123', role: 'admin' });
    studentCookie = (await loginAs(app, 'sv_pro', 'Password123')).cookie;
    adminCookie = (await loginAs(app, 'admin_pro', 'Password123')).cookie;
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    await app.close();
  });

  async function approvePremiumViaQr(
    targetApp: FastifyInstance,
    userCookie: string,
    admCookie: string,
  ): Promise<{ premiumUntil: string }> {
    const orderRes = await targetApp.inject({
      method: 'POST',
      url: '/api/premium/requests',
      headers: { cookie: userCookie, ...CSRF_HEADERS },
      payload: { paymentConfirmed: true, transferNote: 'CK 50k' },
    });
    expect(orderRes.statusCode).toBe(201);
    const order = orderRes.json();

    const approveRes = await targetApp.inject({
      method: 'POST',
      url: `/api/admin/premium-requests/${order.id}/approve`,
      headers: { cookie: admCookie, ...CSRF_HEADERS },
    });
    expect(approveRes.statusCode).toBe(200);
    return approveRes.json();
  }

  it('tài khoản miễn phí bị chặn 403 PREMIUM_REQUIRED ở AI Tutor, Exam Simulation và Analytics', async () => {
    const meRes = await app.inject({
      method: 'GET',
      url: '/api/me',
      headers: { cookie: studentCookie },
    });
    expect(meRes.statusCode).toBe(200);
    expect(meRes.json().isPremium).toBe(false);
    expect(meRes.json().plan).toBe('free');

    const aiRes = await app.inject({
      method: 'POST',
      url: '/api/ai-tutor',
      headers: { cookie: studentCookie, ...CSRF_HEADERS },
      payload: { slug: 'tong-chan', mode: 'explain', code: '' },
    });
    expect(aiRes.statusCode).toBe(403);
    expect(aiRes.json().error.code).toBe('PREMIUM_REQUIRED');

    const examRes = await app.inject({
      method: 'GET',
      url: '/api/exams',
      headers: { cookie: studentCookie },
    });
    expect(examRes.statusCode).toBe(403);
    expect(examRes.json().error.code).toBe('PREMIUM_REQUIRED');

    const analyticsRes = await app.inject({
      method: 'GET',
      url: '/api/analytics',
      headers: { cookie: studentCookie },
    });
    expect(analyticsRes.statusCode).toBe(403);
    expect(analyticsRes.json().error.code).toBe('PREMIUM_REQUIRED');
  });

  it('đăng ký Premium mở khóa AI Tutor, Exam Simulation (tạo -> lưu nháp -> chấm) và Analytics', async () => {
    // Sinh viên không thể tự kích hoạt miễn phí qua /api/premium/subscribe
    const blockedSelfSub = await app.inject({
      method: 'POST',
      url: '/api/premium/subscribe',
      headers: { cookie: studentCookie, ...CSRF_HEADERS },
      payload: { cycle: 'monthly' },
    });
    expect(blockedSelfSub.statusCode).toBe(403);
    expect(blockedSelfSub.json().error.code).toBe('PAYMENT_REQUIRED');

    await approvePremiumViaQr(app, studentCookie, adminCookie);
    const meRes = await app.inject({
      method: 'GET',
      url: '/api/me',
      headers: { cookie: studentCookie },
    });
    expect(meRes.statusCode).toBe(200);
    expect(meRes.json().isPremium).toBe(true);
    expect(meRes.json().premiumCycle).toBe('monthly');

    // AI Tutor - debug mode catches MATLAB syntax/pitfall
    const aiDebug = await app.inject({
      method: 'POST',
      url: '/api/ai-tutor',
      headers: { cookie: studentCookie, ...CSRF_HEADERS },
      payload: {
        slug: 'tong-chan',
        mode: 'debug',
        code: 'if x = 1\n  a = A(0);\nend',
      },
    });
    expect(aiDebug.statusCode).toBe(200);
    expect(aiDebug.json().provider).toBe('builtin');
    expect(aiDebug.json().contentMd).toContain('==');

    // AI Tutor - optimize mode suggests semicolon / vectorization
    const aiOpt = await app.inject({
      method: 'POST',
      url: '/api/ai-tutor',
      headers: { cookie: studentCookie, ...CSRF_HEADERS },
      payload: {
        slug: 'tong-chan',
        mode: 'optimize',
        code: 'S = 0;\nfor i = 1:10\n  v(i) = i\nend',
      },
    });
    expect(aiOpt.statusCode).toBe(200);
    expect(aiOpt.json().contentMd).toContain('zeros');

    const insufficientScope = await app.inject({
      method: 'POST',
      url: '/api/exams',
      headers: { cookie: studentCookie, ...CSRF_HEADERS },
      payload: { mode: 'quick', topics: ['loop'] },
    });
    expect(insufficientScope.statusCode).toBe(400);
    expect(insufficientScope.json().error.code).toBe('INSUFFICIENT_EXAM_QUESTIONS');

    // Exam Simulation: start -> save draft -> submit -> list history
    const startExam = await app.inject({
      method: 'POST',
      url: '/api/exams',
      headers: { cookie: studentCookie, ...CSRF_HEADERS },
      payload: { mode: 'quick', topics: ['loop', 'func'] },
    });
    expect(startExam.statusCode).toBe(201);
    const exam = startExam.json();
    expect(exam.status).toBe('in_progress');
    expect(exam.questions).toHaveLength(2);
    expect(exam.questions.map((question: { topic: string }) => question.topic)).toEqual([
      'loop',
      'func',
    ]);

    const firstSlug = exam.questions[0].slug;
    const draftRes = await app.inject({
      method: 'PUT',
      url: `/api/exams/${exam.id}/draft`,
      headers: { cookie: studentCookie, ...CSRF_HEADERS },
      payload: { slug: firstSlug, code: 'S = 2450;', files: {} },
    });
    expect(draftRes.statusCode).toBe(200);
    expect(draftRes.json().ok).toBe(true);

    const submitExam = await app.inject({
      method: 'POST',
      url: `/api/exams/${exam.id}/submit`,
      headers: { cookie: studentCookie, ...CSRF_HEADERS },
    });
    expect(submitExam.statusCode).toBe(200);
    expect(submitExam.json().status).toBe('submitted');
    expect(submitExam.json().totalScore).toBe(10);
    expect(submitExam.json().results).toHaveLength(2);

    const historyRes = await app.inject({
      method: 'GET',
      url: '/api/exams',
      headers: { cookie: studentCookie },
    });
    expect(historyRes.statusCode).toBe(200);
    expect(historyRes.json()).toHaveLength(1);
    expect(historyRes.json()[0].totalScore).toBe(10);

    // Advanced Learning Analytics
    const analyticsRes = await app.inject({
      method: 'GET',
      url: '/api/analytics',
      headers: { cookie: studentCookie },
    });
    expect(analyticsRes.statusCode).toBe(200);
    const analytics = analyticsRes.json();
    expect(analytics.overview.totalProblems).toBe(3);
    expect(analytics.overview.totalExams).toBe(1);
    expect(analytics.overview.avgExamScore).toBe(10);
    expect(analytics.byTopic).toHaveLength(7);
    expect(analytics.activity14d).toHaveLength(14);
    expect(analytics.recommendations.length).toBeGreaterThan(0);

    // Cancel returns to free
    const cancelRes = await app.inject({
      method: 'POST',
      url: '/api/premium/cancel',
      headers: { cookie: studentCookie, ...CSRF_HEADERS },
    });
    expect(cancelRes.statusCode).toBe(200);
    expect(cancelRes.json().isPremium).toBe(false);
    const aiAfterCancel = await app.inject({
      method: 'POST',
      url: '/api/ai-tutor',
      headers: { cookie: studentCookie, ...CSRF_HEADERS },
      payload: { slug: 'tong-chan', mode: 'hint' },
    });
    expect(aiAfterCancel.statusCode).toBe(403);
  });

  it('mặc định dùng Ollama và chỉ chuyển sang bộ phân tích nếu Ollama không phản hồi', async () => {
    vi.stubEnv('AI_TUTOR_MODE', undefined);
    vi.stubEnv('GEMINI_API_KEY', 'unused-gemini-key');
    vi.stubEnv('OPENAI_API_KEY', 'unused-openai-key');
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ message: { content: 'Dùng vòng lặp bước 2.' } }))
      .mockRejectedValueOnce(new TypeError('local model unavailable'));
    vi.stubGlobal('fetch', fetchMock);
    const headers = { cookie: studentCookie, ...CSRF_HEADERS };
    await approvePremiumViaQr(app, studentCookie, adminCookie);
    const ask = () =>
      app.inject({
        method: 'POST',
        url: '/api/ai-tutor',
        headers,
        payload: { slug: 'tong-chan', mode: 'chat', message: 'Nên dùng bước nhảy nào?' },
      });

    const local = await ask();
    expect(local.statusCode).toBe(200);
    expect(local.json()).toMatchObject({ provider: 'ollama', contentMd: 'Dùng vòng lặp bước 2.' });
    const fallback = await ask();
    expect(fallback.statusCode).toBe(200);
    expect(fallback.json().provider).toBe('builtin');
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      'http://127.0.0.1:11434/api/chat',
      'http://127.0.0.1:11434/api/chat',
    ]);
    const sent = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(sent).toMatchObject({ model: 'qwen3:4b', stream: false, think: false });
    expect(JSON.parse(sent.messages[1].content).question).toBe('Nên dùng bước nhảy nào?');
  });

  it('giữ các bản nháp lưu đồng thời, khóa khi hết giờ và chỉ cộng XP một lần khi cùng nộp', async () => {
    const headers = { cookie: studentCookie, ...CSRF_HEADERS };
    await approvePremiumViaQr(app, studentCookie, adminCookie);
    const start = await app.inject({
      method: 'POST',
      url: '/api/exams',
      headers,
      payload: { mode: 'quick' },
    });
    expect(start.statusCode).toBe(201);
    const { id, questions } = start.json<{ id: string; questions: Array<{ slug: string }> }>();
    const draft = (slug: string, code: string) =>
      app.inject({
        method: 'PUT',
        url: `/api/exams/${id}/draft`,
        headers,
        payload: { slug, code },
      });
    const answers = questions.map(({ slug }, index) => [slug, `x = ${index + 1};`] as const);
    const saves = await Promise.all(answers.map(([slug, code]) => draft(slug, code)));
    expect(saves.map((res) => res.statusCode)).toEqual([200, 200]);

    const endedAt = new Date(Date.now() - 1000);
    await app.db.update(examSessions).set({ endsAt: endedAt }).where(eq(examSessions.id, id));
    const rejected = await draft(answers[0]![0], 'x = 100;');
    expect(rejected.statusCode).toBe(409);
    expect(rejected.json().error.code).toBe('EXAM_CLOSED');

    const quizGrade = acceptedResult();
    quizGrade.verdict = 'partial';
    quizGrade.score = 4;
    quizGrade.checks[0] = {
      ...quizGrade.checks[0]!,
      passed: false,
      score: 4,
      errorTags: ['wrong_value', 'wrong_value'],
    };
    mockGrade.mockResolvedValueOnce(quizGrade);

    await app.db.insert(submissions).values([
      {
        id: randomUUID(),
        userId: studentId,
        problemSlug: answers[0]![0],
        code: '',
        status: 'running',
      },
      {
        id: randomUUID(),
        userId: studentId,
        problemSlug: answers[0]![0],
        code: '',
        status: 'done',
        verdict: 'system_error',
      },
    ]);
    const submit = () => app.inject({ method: 'POST', url: `/api/exams/${id}/submit`, headers });
    const [analytics, one, two] = await Promise.all([
      app.inject({ method: 'GET', url: '/api/analytics', headers }),
      submit(),
      submit(),
    ]);

    expect([analytics.statusCode, one.statusCode, two.statusCode]).toEqual([200, 200, 200]);
    expect(one.json()).toMatchObject({
      status: 'submitted',
      submittedAt: endedAt.toISOString(),
      totalScore: 7,
      answers: Object.fromEntries(answers.map(([slug, code]) => [slug, { code, files: {} }])),
    });
    expect(two.json().results).toEqual(one.json().results);
    expect(mockGrade).toHaveBeenCalledTimes(2);
    const awards = await app.db.select().from(xpEvents).where(eq(xpEvents.refId, id));
    expect(awards).toHaveLength(1);
    expect(analytics.json()).toMatchObject({
      overview: { totalExams: 1, avgExamScore: 7, totalSubmissions: 0, accuracyRate: null, xp: 20 },
      examTrend: [{ id, totalScore: 7 }],
      topErrors: [{ tag: 'wrong_value', count: 1 }],
    });
    expect(analytics.json().recommendations[0]).toMatchObject({
      slug: answers[0]![0],
      priority: 'high',
    });
  });

  it('gửi đủ ngữ cảnh hội thoại, thử OpenAI khi Gemini lỗi kết nối và dùng phân tích tích hợp khi cả hai lỗi', async () => {
    vi.stubEnv('AI_TUTOR_MODE', 'cloud');
    vi.stubEnv('GEMINI_API_KEY', 'gemini-test-key');
    vi.stubEnv('OPENAI_API_KEY', 'openai-test-key');
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockRejectedValueOnce(new TypeError('network error'))
      .mockResolvedValueOnce(
        Response.json({ choices: [{ message: { content: 'Hãy kiểm tra cận lặp.' } }] }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(Response.json({ choices: [] }))
      .mockResolvedValueOnce(
        Response.json({
          candidates: [
            {
              content: {
                parts: [
                  { text: 'Nội dung suy luận', thought: true },
                  { text: 'Bạn có thể dùng bước nhảy 2.' },
                ],
              },
            },
          ],
        }),
      );
    vi.stubGlobal('fetch', fetchMock);

    const headers = { cookie: studentCookie, ...CSRF_HEADERS };
    await approvePremiumViaQr(app, studentCookie, adminCookie);

    const payload = {
      slug: 'tong-chan',
      mode: 'chat',
      code: 'S = helper(10);',
      files: { 'helper.m': 'function y = helper(n)\ny = n;\nend' },
      lastError: 'Sai kích thước',
      failedChecks: ['Biến S đúng'],
      history: [
        { role: 'user', content: 'Nên bắt đầu thế nào?' },
        { role: 'assistant', content: 'Hãy kiểm tra vòng lặp.' },
      ],
      message: 'Giải thích thêm bước đó',
    };
    const ask = (body: object) =>
      app.inject({ method: 'POST', url: '/api/ai-tutor', headers, payload: body });

    const empty = await ask({ ...payload, message: '   ' });
    expect(empty.statusCode).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();

    const reply = await ask(payload);
    expect(reply.statusCode).toBe(200);
    expect(reply.json()).toMatchObject({ provider: 'openai', contentMd: 'Hãy kiểm tra cận lặp.' });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [geminiUrl, geminiRequest] = fetchMock.mock.calls[0]!;
    const [openaiUrl, openaiRequest] = fetchMock.mock.calls[1]!;
    expect(geminiUrl).not.toContain('gemini-test-key');
    expect(geminiRequest?.headers).toMatchObject({ 'x-goog-api-key': 'gemini-test-key' });
    expect(openaiUrl).toBe('https://api.openai.com/v1/chat/completions');
    const geminiPrompt = JSON.parse(String(geminiRequest?.body)).contents[0].parts[0].text;
    const openaiPrompt = JSON.parse(String(openaiRequest?.body)).messages[1].content;
    expect(geminiPrompt).toBe(openaiPrompt);
    expect(JSON.parse(openaiPrompt)).toMatchObject({
      code: payload.code,
      files: payload.files,
      history: payload.history,
      question: payload.message,
      lastError: payload.lastError,
      failedChecks: payload.failedChecks,
    });

    const fallback = await ask({
      ...payload,
      mode: 'optimize',
      code: '',
      files: {
        'helper.m': 'function v = helper(n)\nfor i = 1:n\nv(i) = i\nend\nend',
      },
    });
    expect(fallback.statusCode).toBe(200);
    expect(fallback.json()).toMatchObject({
      provider: 'builtin',
      contentMd: expect.stringContaining('helper.m'),
    });
    expect(fallback.json().contentMd).toContain('zeros');

    const gemini = await ask({ ...payload, mode: 'hint' });
    expect(gemini.json()).toMatchObject({
      provider: 'gemini',
      contentMd: 'Bạn có thể dùng bước nhảy 2.',
    });
    expect(fetchMock).toHaveBeenCalledTimes(5);

    vi.stubEnv('GEMINI_API_KEY', '');
    vi.stubEnv('OPENAI_API_KEY', '');
    const debug = await ask({
      ...payload,
      mode: 'debug',
      files: { 'helper.m': 'function y = helper(n)\nfor i = 1:n\ny = sum(1:i);\nend\nend' },
    });
    expect(debug.json().contentMd).toContain('Đang gọi hàm không được phép: `sum`');
    expect(debug.json().contentMd).not.toContain('Thiếu cấu trúc hoặc lời gọi bắt buộc');
  });

  it('Admin có thể bật/tắt gói Premium cho tài khoản sinh viên', async () => {
    const grantRes = await app.inject({
      method: 'PATCH',
      url: `/api/admin/users/${studentId}`,
      headers: { cookie: adminCookie, ...CSRF_HEADERS },
      payload: { plan: 'premium' },
    });
    expect(grantRes.statusCode).toBe(200);
    expect(grantRes.json().plan).toBe('premium');

    const meRes = await app.inject({
      method: 'GET',
      url: '/api/me',
      headers: { cookie: studentCookie },
    });
    expect(meRes.json().isPremium).toBe(true);
  });

  it('bài tập có premium: true bị khóa đối với tài khoản Free và tự mở khóa sau khi đăng ký Premium', async () => {
    const proProblems = MOCK_PROBLEMS.map((p) => (p.level === 3 ? { ...p, premium: true } : p));
    const proApp = await buildApp({ problems: proProblems });
    try {
      await seedUser(proApp, { username: 'sv_lock', password: 'Password123' });
      await seedUser(proApp, { username: 'admin_pro_lock', password: 'Password123', role: 'admin' });
      const { cookie } = await loginAs(proApp, 'sv_lock', 'Password123');

      const hardSlug = proProblems.find((p) => p.premium)!.slug;

      const listFree = await proApp.inject({
        method: 'GET',
        url: '/api/problems',
        headers: { cookie },
      });
      const hardItemFree = listFree.json().items.find((i: { slug: string }) => i.slug === hardSlug);
      expect(hardItemFree.premium).toBe(true);
      expect(hardItemFree.locked).toBe(true);
      expect(hardItemFree.excerpt).toBe('');

      const detailFree = await proApp.inject({
        method: 'GET',
        url: `/api/problems/${hardSlug}`,
        headers: { cookie },
      });
      expect(detailFree.statusCode).toBe(403);
      expect(detailFree.json().error.code).toBe('PREMIUM_REQUIRED');

      const submitFree = await proApp.inject({
        method: 'POST',
        url: '/api/submissions',
        headers: { cookie, ...CSRF_HEADERS },
        payload: { slug: hardSlug, code: 'x = 1;', files: {} },
      });
      expect(submitFree.statusCode).toBe(403);
      expect(submitFree.json().error.code).toBe('PREMIUM_REQUIRED');

      const proAdminCookie = (await loginAs(proApp, 'admin_pro_lock', 'Password123')).cookie;
      await approvePremiumViaQr(proApp, cookie, proAdminCookie);

      const listPro = await proApp.inject({
        method: 'GET',
        url: '/api/problems',
        headers: { cookie },
      });
      const hardItemPro = listPro.json().items.find((i: { slug: string }) => i.slug === hardSlug);
      expect(hardItemPro.premium).toBe(true);
      expect(hardItemPro.locked).toBe(false);

      const detailPro = await proApp.inject({
        method: 'GET',
        url: `/api/problems/${hardSlug}`,
        headers: { cookie },
      });
      expect(detailPro.statusCode).toBe(200);
      expect(detailPro.json().slug).toBe(hardSlug);
    } finally {
      await proApp.close();
    }
  });

  it('Exam Simulation chuẩn hóa publicChecks tiếng Việt, không cộng XP cho bài thi 0 điểm và giới hạn tốc độ tạo đề', async () => {
    const headers = { cookie: studentCookie, ...CSRF_HEADERS };
    await approvePremiumViaQr(app, studentCookie, adminCookie);

    // Nộp bài thi đạt 0 điểm -> không cộng XP (chống farm XP nộp trắng)
    mockGrade.mockResolvedValue({
      verdict: 'wrong',
      score: 0,
      maxScore: 10,
      checks: [],
      message: 'Chưa đúng',
      errorTags: [],
      output: '',
      engineVersion: '0.1.0',
      durationMs: 5,
    });

    const created = await app.inject({
      method: 'POST',
      url: '/api/exams',
      headers,
      payload: { mode: 'quick' },
    });
    expect(created.statusCode).toBe(201);
    const exam = created.json();
    // Kiểm tra nhãn tiêu chí tiếng Việt chuẩn hóa (không phải raw id như fn-ucln hay ast-while)
    for (const q of exam.questions) {
      const totalMax = q.publicChecks.reduce((s: number, c: { maxScore: number }) => s + c.maxScore, 0);
      expect(totalMax).toBe(10);
      for (const c of q.publicChecks) {
        expect(c.label).not.toBe(c.id);
      }
    }

    const submitted = await app.inject({
      method: 'POST',
      url: `/api/exams/${exam.id}/submit`,
      headers,
    });
    expect(submitted.statusCode).toBe(200);
    expect(submitted.json().totalScore).toBe(0);

    const awards = await app.db.select().from(xpEvents).where(eq(xpEvents.refId, exam.id));
    expect(awards).toHaveLength(0);

    // Tạo thêm 9 đề (tổng 10) thành công, lần thứ 11 bị rate limit 429
    for (let i = 0; i < 9; i++) {
      const res = await app.inject({
        method: 'POST',
        url: '/api/exams',
        headers,
        payload: { mode: 'quick' },
      });
      expect(res.statusCode).toBe(201);
    }
    const rateLimited = await app.inject({
      method: 'POST',
      url: '/api/exams',
      headers,
      payload: { mode: 'quick' },
    });
    expect(rateLimited.statusCode).toBe(429);
    expect(rateLimited.json().error.code).toBe('RATE_LIMITED');
  });

  it('mua gói Premium 50k qua QR -> Admin duyệt -> hiệu lực đúng 1 tháng và tự tắt khi hết hạn', async () => {
    // Kiểm tra logic cộng đúng 1 tháng dương lịch
    expect(addOneMonth(new Date('2026-12-05T02:15:00.000Z')).toISOString()).toBe(
      '2027-01-05T02:15:00.000Z',
    );
    expect(addOneMonth(new Date('2026-01-31T10:00:00.000Z')).toISOString()).toBe(
      '2026-02-28T10:00:00.000Z',
    );

    const headers = { cookie: studentCookie, ...CSRF_HEADERS };

    // Gửi yêu cầu chuyển khoản 50k
    const createRes = await app.inject({
      method: 'POST',
      url: '/api/premium/requests',
      headers,
      payload: { paymentConfirmed: true, transferNote: 'CK Techcombank 50k' },
    });
    expect(createRes.statusCode).toBe(201);
    const firstOrder = createRes.json();
    expect(firstOrder.amountVnd).toBe(50000);
    expect(firstOrder.durationMonths).toBe(1);
    expect(firstOrder.referenceCode).toMatch(/^PRO-/);

    // Chặn gửi trùng khi đang có đơn chờ duyệt
    const dupRes = await app.inject({
      method: 'POST',
      url: '/api/premium/requests',
      headers,
      payload: { paymentConfirmed: true },
    });
    expect(dupRes.statusCode).toBe(409);
    expect(dupRes.json().error.code).toBe('PREMIUM_REQUEST_PENDING');

    // Admin từ chối đơn đầu
    const rejectRes = await app.inject({
      method: 'POST',
      url: `/api/admin/premium-requests/${firstOrder.id}/reject`,
      headers: { cookie: adminCookie, ...CSRF_HEADERS },
      payload: { reason: 'Chưa nhận được tiền' },
    });
    expect(rejectRes.statusCode).toBe(200);

    // Sau khi bị từ chối, sinh viên có thể gửi lại yêu cầu mới và được Admin duyệt
    const approved = await approvePremiumViaQr(app, studentCookie, adminCookie);
    expect(new Date(approved.premiumUntil).getTime()).toBeGreaterThan(Date.now() + 27 * 86400_000);

    // Giả lập đã hết hạn đúng 1 tháng -> tự động tắt về gói free cả ở API lẫn DB
    await app.db
      .update(users)
      .set({ premiumUntil: new Date(Date.now() - 1000) })
      .where(eq(users.id, studentId));

    const expiredMe = await app.inject({
      method: 'GET',
      url: '/api/me',
      headers: { cookie: studentCookie },
    });
    expect(expiredMe.statusCode).toBe(200);
    expect(expiredMe.json().isPremium).toBe(false);
    expect(expiredMe.json().plan).toBe('free');
    expect(expiredMe.json().premiumUntil).toBeNull();

    const [dbUser] = await app.db.select().from(users).where(eq(users.id, studentId)).limit(1);
    expect(dbUser?.plan).toBe('free');
    expect(dbUser?.premiumUntil).toBeNull();

    const blockedAfterExpiry = await app.inject({
      method: 'POST',
      url: '/api/ai-tutor',
      headers,
      payload: { slug: 'tong-chan', mode: 'explain', code: '' },
    });
    expect(blockedAfterExpiry.statusCode).toBe(403);
    expect(blockedAfterExpiry.json().error.code).toBe('PREMIUM_REQUIRED');
  });
});
