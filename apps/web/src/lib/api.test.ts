import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from './api';

const legacySummary = {
  overview: {
    totalProblems: 1,
    solvedProblems: 0,
    attemptedProblems: 0,
    totalSubmissions: 0,
    acceptedSubmissions: 0,
    accuracyRate: null,
    avgScore: null,
    firstTryRate: null,
    totalExams: 1,
    avgExamScore: 8,
    readinessScore: 20,
    streak: 0,
    xp: 20,
    level: 1,
  },
  byTopic: [],
  byLevel: [],
  strengths: [],
  weaknesses: [],
  topErrors: [],
  activity14d: [],
  recommendations: [],
};

const submittedExam = {
  id: 'exam-finished',
  title: 'Thi thử nhanh',
  mode: 'quick',
  status: 'submitted',
  durationMinutes: 30,
  startedAt: '2026-12-04T06:00:00.000Z',
  endsAt: '2026-12-04T06:30:00.000Z',
  submittedAt: '2026-12-04T06:15:00.000Z',
  totalScore: 8,
  maxScore: 10,
  questionCount: 2,
};

afterEach(() => vi.unstubAllGlobals());

describe('api.getAnalytics', () => {
  it('uses the legacy exam history when examTrend is absent', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(Response.json(legacySummary))
      .mockResolvedValueOnce(
        Response.json([
          submittedExam,
          {
            ...submittedExam,
            id: 'exam-unfinished',
            status: 'in_progress',
            submittedAt: null,
            totalScore: null,
          },
        ]),
      );
    vi.stubGlobal('fetch', fetchMock);

    await expect(api.getAnalytics()).resolves.toMatchObject({
      overview: legacySummary.overview,
      examTrend: [
        {
          id: submittedExam.id,
          title: submittedExam.title,
          submittedAt: submittedExam.submittedAt,
          totalScore: submittedExam.totalScore,
          maxScore: submittedExam.maxScore,
        },
      ],
    });
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(['/api/analytics', '/api/exams']);
  });

  it('keeps the report available if legacy exam history cannot be loaded', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(Response.json(legacySummary))
      .mockResolvedValueOnce(new Response(null, { status: 503 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(api.getAnalytics()).resolves.toMatchObject({
      overview: legacySummary.overview,
      examTrend: [],
    });
  });

  it('uses an explicit empty trend from the current API without another request', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ ...legacySummary, examTrend: [] }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(api.getAnalytics()).resolves.toMatchObject({ examTrend: [] });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
