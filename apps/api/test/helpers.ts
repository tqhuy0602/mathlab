import crypto from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import type { GradeResult, Role } from '@mlab/schemas';
import type { ProblemDef } from '../src/grading.js';
import { users } from '../src/db/schema.js';
import { hashPassword } from '../src/auth/password.js';

export const CSRF_HEADERS = { 'x-requested-with': 'mlab' };

export const MOCK_PROBLEMS: ProblemDef[] = [
  {
    slug: 'tong-chan',
    number: 1,
    title: 'Tổng các số chẵn',
    topic: 'loop',
    level: 1,
    source: 'Đề 1 · 2020–2021',
    tags: ['for', 'tong'],
    starter: 'S = 0;\n',
    functionFiles: {},
    statementMd: 'Viết chương trình tính $S = 2 + 4 + \\dots + 98$ bằng vòng lặp `for`.\nLưu kết quả vào biến `S`.',
    expectedMd: 'Biến `S` chứa tổng cần tính.',
    hints: [
      'Các số chẵn từ 2 đến 98 cách nhau 2 đơn vị.',
      'Dùng `for k = 2:2:98`.',
      'S = 0; for k = 2:2:98; S = S + ...; end',
    ],
    solution: 'S = 0;\nfor k = 2:2:98\n    S = S + k;\nend',
    solutionFiles: {},
    solutionMd: '```matlab\nS = 0;\nfor k = 2:2:98\n    S = S + k;\nend\n```\nGiải thích chi tiết.',
    checks: [
      { id: 'v-S', kind: 'value', varName: 'S', weight: 7 },
      { id: 'ast-for', kind: 'ast', rule: 'uses', names: ['for'], weight: 3 },
      { id: 'ast-nosum', kind: 'ast', rule: 'notCalls', names: ['sum'], weight: 0, verdict: 'requirement' },
    ],
  },
  {
    slug: 'ucln',
    number: 14,
    title: 'Hàm Euclid tìm ƯCLN',
    topic: 'func',
    level: 2,
    source: 'Đề 3 · 2021–2022',
    tags: ['function', 'while'],
    starter: 'd = ucln(12, 18)\n',
    functionFiles: {
      'ucln.m': 'function d = ucln(a, b)\nd = 0;\nend\n',
    },
    statementMd: 'Viết hàm `d = ucln(a, b)` trả về ước chung lớn nhất bằng thuật toán Euclid.',
    expectedMd: '`ucln(12, 18)` trả về `6`.',
    hints: [
      'ƯCLN(a, b) = ƯCLN(b, a mod b).',
      'Dùng `while b ~= 0` và `mod`.',
      'while b ~= 0; r = mod(a,b); a = b; b = r; end',
    ],
    solution: 'd = ucln(12, 18)',
    solutionFiles: {
      'ucln.m': 'function d = ucln(a, b)\nwhile b ~= 0\nr = mod(a, b); a = b; b = r;\nend\nd = a;\nend',
    },
    solutionMd: 'SECRET_SOLUTION_UCLN_MARKER\n```matlab\nfunction d = ucln(a, b)\n```',
    checks: [
      {
        id: 'fn-ucln',
        kind: 'function',
        fn: 'ucln',
        cases: [
          [12, 18],
          [99991, 12345],
        ],
        randomCases: 10,
        weight: 7,
      },
      { id: 'ast-while', kind: 'ast', rule: 'uses', names: ['while'], weight: 3 },
    ],
  },
  {
    slug: 'nhap-n',
    number: 30,
    title: 'Tính tổng với input',
    topic: 'basic',
    level: 3,
    source: 'Đề 2 · 2023–2024',
    tags: ['input'],
    starter: 'n = input("n = ");\n',
    functionFiles: {},
    statementMd: 'Nhập `n` từ bàn phím và tính tổng `1..n`.',
    expectedMd: 'Biến `S` bằng tổng từ 1 đến `n`.',
    hints: ['Dùng `input`.', 'Dùng công thức hoặc vòng lặp.', 'S = sum(1:n);'],
    solution: 'n = input("n = ");\nS = sum(1:n);',
    solutionFiles: {},
    solutionMd: 'SECRET_INPUT_SOLUTION',
    checks: [
      {
        id: 'in-1',
        kind: 'input',
        inputSets: [['5'], ['100']],
        varNames: ['S'],
        weight: 10,
      },
    ],
  },
];

export async function seedUser(
  app: FastifyInstance,
  opts: {
    username: string;
    password: string;
    role?: Role;
    mustChangePassword?: boolean;
    tempPasswordExpiresAt?: Date | null;
    status?: 'active' | 'locked' | 'deleted';
    cohort?: string | null;
    displayName?: string | null;
    expiresAt?: Date | null;
  },
): Promise<string> {
  const id = crypto.randomUUID();
  const passwordHash = await hashPassword(opts.password);
  await app.db.insert(users).values({
    id,
    username: opts.username.toLowerCase(),
    displayName: opts.displayName ?? null,
    cohort: opts.cohort ?? null,
    role: opts.role ?? 'student',
    passwordHash,
    mustChangePassword: opts.mustChangePassword ?? false,
    tempPasswordExpiresAt: opts.tempPasswordExpiresAt ?? null,
    status: opts.status ?? 'active',
    expiresAt: opts.expiresAt ?? null,
    failedLogins: 0,
    lockedUntil: null,
    createdBy: null,
    lastLoginAt: null,
    examDate: null,
    deletedAt: null,
    createdAt: new Date(),
  });
  return id;
}

export function extractCookie(setCookieHeader: string | string[] | undefined): string {
  const list = Array.isArray(setCookieHeader)
    ? setCookieHeader
    : setCookieHeader
      ? [setCookieHeader]
      : [];
  const match = list.find((c) => c.startsWith('mlab_sid='));
  if (!match) throw new Error('Không tìm thấy cookie mlab_sid');
  return match.split(';')[0]!;
}

export async function loginAs(
  app: FastifyInstance,
  username: string,
  password: string,
  remember = false,
): Promise<{ cookie: string; rawToken: string; setCookie: string }> {
  const res = await app.inject({
    method: 'POST',
    url: '/api/auth/login',
    headers: CSRF_HEADERS,
    payload: { username, password, remember },
  });
  if (res.statusCode !== 200) {
    throw new Error(`Đăng nhập thất bại (${res.statusCode}): ${res.body}`);
  }
  const rawSetCookie = res.headers['set-cookie'];
  const setCookie = Array.isArray(rawSetCookie) ? rawSetCookie[0]! : String(rawSetCookie ?? '');
  const cookie = extractCookie(rawSetCookie);
  const rawToken = cookie.slice('mlab_sid='.length);
  return { cookie, rawToken, setCookie };
}

export function makeAcceptedGradeResult(overrides: Partial<GradeResult> = {}): GradeResult {
  return {
    verdict: 'accepted',
    score: 10,
    maxScore: 10,
    checks: [
      {
        id: 'v-S',
        kind: 'value',
        label: 'Biến S = 2450',
        passed: true,
        score: 7,
        maxScore: 7,
        errorTags: [],
      },
      {
        id: 'ast-for',
        kind: 'ast',
        label: 'Dùng vòng lặp for',
        passed: true,
        score: 3,
        maxScore: 3,
        errorTags: [],
      },
    ],
    message: 'Đúng rồi!',
    errorTags: [],
    output: '',
    engineVersion: '0.1.0-mock',
    durationMs: 12,
    ...overrides,
  };
}

export function makePartialGradeResult(score = 5): GradeResult {
  return {
    verdict: 'partial',
    score,
    maxScore: 10,
    checks: [
      {
        id: 'v-S',
        kind: 'value',
        label: 'Biến S = 2450',
        passed: false,
        score: 0,
        maxScore: 7,
        expected: '2450',
        actual: '0',
        explanation: 'Tổng chưa đúng.',
        errorTags: ['off-by-one-loop'],
      },
    ],
    message: `Gần được rồi: ${score}/10.`,
    errorTags: ['off-by-one-loop'],
    output: '',
    engineVersion: '0.1.0-mock',
    durationMs: 8,
  };
}
