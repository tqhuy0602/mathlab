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
import { SlidingWindowLimiter } from './rate-limit.js';
import { registerAuthRoutes } from './routes/auth.js';
import { createProblemStore, registerProblemRoutes } from './routes/problems.js';
import { registerSubmissionRoutes } from './routes/submissions.js';
import { registerAdminRoutes } from './routes/admin.js';

declare module 'fastify' {
  interface FastifyInstance {
    db: Database;
  }
}

export interface BuildAppOptions {
  dbDir?: string;
  problems?: ProblemDef[];
  problemsDir?: string;
  logger?: boolean;
  webOrigin?: string;
  bodyLimit?: number;
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_PROBLEMS_DIR = path.resolve(__dirname, '../../../content/problems');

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
    const reason = issue?.message ?? first.message ?? '';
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

  const app = Fastify({
    logger: options.logger ?? false,
    ...(options.bodyLimit !== undefined ? { bodyLimit: options.bodyLimit } : {}),
  });

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  app.decorate('db', db);

  await app.register(cookie);
  await app.register(cors, {
    origin: options.webOrigin ?? process.env.WEB_ORIGIN ?? 'http://localhost:5173',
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

  app.addHook('onRequest', async (request) => {
    if (request.url.startsWith('/api/')) {
      verifyCsrf(request);
    }
  });

  app.setNotFoundHandler((_request, reply) => {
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
  const submissionLimiter = new SlidingWindowLimiter(10, 60 * 1000);

  await registerAuthRoutes(app, { db, loginIpLimiter });
  await registerProblemRoutes(app, { db, store });
  await registerSubmissionRoutes(app, { db, store, submissionLimiter });
  await registerAdminRoutes(app, { db });

  app.addHook('onClose', async () => {
    await closeDefaultGradingPool();
    await client.close();
  });

  return app;
}
