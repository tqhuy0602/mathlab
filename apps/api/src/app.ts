import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Fastify, { type FastifyInstance } from 'fastify';
import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import swagger from '@fastify/swagger';
import {
  hasZodFastifySchemaValidationErrors,
  jsonSchemaTransform,
  serializerCompiler,
  validatorCompiler,
} from 'fastify-type-provider-zod';
import { createDb, type Database } from './db/index.js';
import { AppError, formatErrorBody } from './errors.js';
import { loadProblems, type ProblemDef } from './grading.js';
import { closeDefaultGradingPool } from './grading-pool.js';
import { verifyCsrf } from './auth/middleware.js';
import { expireDuePremiumUsers } from './auth/premium.js';
import { SlidingWindowLimiter } from './rate-limit.js';
import { registerAuthRoutes } from './routes/auth.js';
import { createProblemStore, registerProblemRoutes } from './routes/problems.js';
import { registerSubmissionRoutes } from './routes/submissions.js';
import { registerAdminRoutes } from './routes/admin.js';
import { registerPremiumRoutes } from './routes/premium.js';
import { registerAiTutorRoutes } from './routes/ai-tutor.js';
import { registerExamRoutes } from './routes/exams.js';
import { registerAnalyticsRoutes } from './routes/analytics.js';

declare module 'fastify' {
  interface FastifyInstance {
    db: Database;
  }
}

export interface BuildAppOptions {
  dbDir?: string;
  problems?: ProblemDef[];
  problemsDir?: string;
  staticDir?: string;
  logger?: boolean;
  webOrigin?: string;
  bodyLimit?: number;
  trustProxy?: number;
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_PROBLEMS_DIR = path.resolve(__dirname, '../../../content/problems');
const DEFAULT_STATIC_DIR = path.resolve(__dirname, '../../web/dist');

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
};

function localizeValidationReason(reason: string): string {
  const maxChars = reason.match(/^String must contain at most (\d+) character\(s\)$/);
  if (maxChars) return `không được vượt quá ${maxChars[1]} ký tự`;
  const minChars = reason.match(/^String must contain at least (\d+) character\(s\)$/);
  if (minChars) return `phải có ít nhất ${minChars[1]} ký tự`;
  if (reason === 'Required') return 'không được để trống';
  if (/^Expected string, received /.test(reason)) return 'phải là chuỗi ký tự';
  if (/^Expected number, received /.test(reason)) return 'phải là số';
  if (/^Expected object, received /.test(reason)) return 'phải là đối tượng hợp lệ';
  return reason;
}

function extractValidationDetail(err: unknown): string {
  if (hasZodFastifySchemaValidationErrors(err)) {
    const first = err.validation[0];
    if (!first) return '';
    const issue = (first.params as { issue?: { path?: Array<string | number>; message?: string } })
      ?.issue;
    const pathFromIssue = issue?.path?.length ? issue.path.join('.') : '';
    const pathFromInstance = first.instancePath
      ? first.instancePath.replace(/^\//, '').replace(/\//g, '.')
      : '';
    const field = pathFromIssue || pathFromInstance;
    const rawReason = issue?.message ?? first.message ?? '';
    const reason = rawReason ? localizeValidationReason(rawReason) : '';
    if (field && reason) return `: ${field} (${reason})`;
    if (field) return `: ${field}`;
    if (reason) return `: ${reason}`;
  }
  return '';
}

export async function buildApp(options: BuildAppOptions = {}): Promise<FastifyInstance> {
  const { client, db } = await createDb(options.dbDir);

  const problems =
    options.problems !== undefined
      ? options.problems
      : await loadProblems(options.problemsDir ?? DEFAULT_PROBLEMS_DIR);

  const store = createProblemStore(problems);

  const proxyHops = options.trustProxy ?? Number(process.env.TRUST_PROXY_HOPS ?? 0);
  if (!Number.isSafeInteger(proxyHops) || proxyHops < 0) {
    throw new Error('TRUST_PROXY_HOPS phải là số nguyên không âm.');
  }

  const app = Fastify({
    logger: options.logger ?? false,
    trustProxy: (_address, hop) => hop < proxyHops,
    ...(options.bodyLimit !== undefined ? { bodyLimit: options.bodyLimit } : {}),
  });

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  app.decorate('db', db);

  await app.register(cookie);
  const configuredOrigin = options.webOrigin ?? process.env.WEB_ORIGIN;
  await app.register(cors, {
    origin: configuredOrigin?.split(',').map((origin) => origin.trim()).filter(Boolean) ?? false,
    credentials: true,
  });
  await app.register(swagger, {
    openapi: {
      info: {
        title: 'MATLAB Lab API',
        version: '0.1.0',
      },
    },
    transform: jsonSchemaTransform,
  });

  app.addContentTypeParser(
    ['text/csv', 'application/csv'],
    { parseAs: 'string' },
    (_req, body, done) => {
      done(null, body);
    },
  );

  app.addHook('onRequest', async (request, reply) => {
    if (request.url.startsWith('/api/')) {
      reply.header('Cache-Control', 'no-store');
      verifyCsrf(request);
    }
  });

  const resolvedStaticDir =
    options.staticDir ??
    (process.env.SERVE_STATIC === 'true' ? DEFAULT_STATIC_DIR : undefined);
  const hasStaticSpa = Boolean(
    resolvedStaticDir && fs.existsSync(path.join(resolvedStaticDir, 'index.html')),
  );

  app.get('/api/health', async () => ({
    ok: true,
    problems: store.list.length,
  }));

  app.setNotFoundHandler((request, reply) => {
    if (
      hasStaticSpa &&
      resolvedStaticDir &&
      (request.method === 'GET' || request.method === 'HEAD') &&
      !request.url.startsWith('/api/')
    ) {
      const urlPath = (request.url.split('?')[0] ?? '/').replace(/^\/+/, '');
      const candidate = path.resolve(resolvedStaticDir, urlPath);
      const isSafe =
        candidate === resolvedStaticDir ||
        candidate.startsWith(`${resolvedStaticDir}${path.sep}`);

      let targetFile = path.join(resolvedStaticDir, 'index.html');
      let isAsset = false;
      if (urlPath && isSafe && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        targetFile = candidate;
        isAsset = urlPath.startsWith('assets/');
      }

      const ext = path.extname(targetFile).toLowerCase();
      reply.type(MIME_TYPES[ext] ?? 'application/octet-stream');
      if (isAsset) {
        reply.header('Cache-Control', 'public, max-age=31536000, immutable');
      } else {
        reply.header('Cache-Control', 'no-cache');
      }
      return reply.status(200).send(fs.createReadStream(targetFile));
    }

    return reply
      .status(404)
      .send(formatErrorBody('NOT_FOUND', 'Không tìm thấy địa chỉ yêu cầu.'));
  });

  app.setErrorHandler((err, _request, reply) => {
    if (err instanceof AppError) {
      return reply.status(err.statusCode).send(formatErrorBody(err.code, err.message));
    }

    const fastifyErr = err as {
      code?: string;
      statusCode?: number;
      validation?: unknown;
      message?: string;
    };

    if (
      fastifyErr.code === 'FST_ERR_CTP_INVALID_JSON_BODY' ||
      fastifyErr.code === 'FST_ERR_CTP_EMPTY_JSON_BODY'
    ) {
      return reply
        .status(400)
        .send(formatErrorBody('BAD_JSON', 'Dữ liệu gửi lên không phải JSON hợp lệ.'));
    }

    if (fastifyErr.code === 'FST_ERR_CTP_BODY_TOO_LARGE' || fastifyErr.statusCode === 413) {
      return reply
        .status(413)
        .send(
          formatErrorBody(
            'BODY_TOO_LARGE',
            'Dữ liệu gửi lên vượt quá kích thước cho phép.',
          ),
        );
    }

    if (
      fastifyErr.code === 'FST_ERR_CTP_INVALID_MEDIA_TYPE' ||
      fastifyErr.statusCode === 415
    ) {
      return reply
        .status(415)
        .send(
          formatErrorBody(
            'UNSUPPORTED_MEDIA_TYPE',
            'Định dạng dữ liệu gửi lên không được hỗ trợ.',
          ),
        );
    }

    if (hasZodFastifySchemaValidationErrors(err)) {
      const detail = extractValidationDetail(err);
      return reply
        .status(400)
        .send(
          formatErrorBody(
            'VALIDATION_ERROR',
            `Dữ liệu gửi lên không hợp lệ${detail}.`,
          ),
        );
    }

    if (fastifyErr.validation || fastifyErr.code === 'FST_ERR_VALIDATION') {
      return reply
        .status(400)
        .send(formatErrorBody('VALIDATION_ERROR', 'Dữ liệu gửi lên không hợp lệ.'));
    }

    if (fastifyErr.statusCode === 429) {
      const retryAfter = reply.getHeader('retry-after');
      const sec =
        typeof retryAfter === 'number' || typeof retryAfter === 'string'
          ? Number(retryAfter)
          : NaN;
      const msg =
        Number.isFinite(sec) && sec > 0
          ? `Bạn thao tác quá nhanh. Thử lại sau ${sec} giây.`
          : 'Bạn thao tác quá nhanh. Vui lòng thử lại sau.';
      return reply.status(429).send(formatErrorBody('RATE_LIMITED', msg));
    }

    if (
      typeof fastifyErr.statusCode === 'number' &&
      fastifyErr.statusCode >= 400 &&
      fastifyErr.statusCode < 500
    ) {
      return reply
        .status(fastifyErr.statusCode)
        .send(formatErrorBody('BAD_REQUEST', 'Yêu cầu không hợp lệ.'));
    }

    app.log.error(err);
    return reply
      .status(500)
      .send(
        formatErrorBody(
          'INTERNAL_ERROR',
          'Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.',
        ),
      );
  });

  const loginIpLimiter = new SlidingWindowLimiter(20, 15 * 60 * 1000);
  const registerIpLimiter = new SlidingWindowLimiter(15, 15 * 60 * 1000);
  const statusCheckLimiter = new SlidingWindowLimiter(180, 5 * 60 * 1000);
  const submissionLimiter = new SlidingWindowLimiter(10, 60 * 1000);
  const aiLimiter = new SlidingWindowLimiter(30, 60 * 1000);
  const examStartLimiter = new SlidingWindowLimiter(10, 15 * 60 * 1000);
  const examSubmitLimiter = new SlidingWindowLimiter(15, 60 * 1000);

  await registerAuthRoutes(app, { db, loginIpLimiter, registerIpLimiter, statusCheckLimiter });
  await registerProblemRoutes(app, { db, store });
  await registerSubmissionRoutes(app, { db, store, submissionLimiter });
  await registerAdminRoutes(app, { db });
  await registerPremiumRoutes(app, { db });
  await registerAiTutorRoutes(app, { db, store, aiLimiter });
  await registerExamRoutes(app, { db, store, examStartLimiter, examSubmitLimiter });
  await registerAnalyticsRoutes(app, { db, store });

  await expireDuePremiumUsers(db);
  const premiumExpirySweep = setInterval(() => {
    void expireDuePremiumUsers(db).catch((err) => {
      app.log.error(err, 'Không thể quét hết hạn gói Premium');
    });
  }, 5 * 60 * 1000);
  premiumExpirySweep.unref?.();

  app.addHook('onClose', async () => {
    clearInterval(premiumExpirySweep);
    await closeDefaultGradingPool();
    await client.close();
  });

  return app;
}
