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
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_PROBLEMS_DIR = path.resolve(__dirname, '../../../content/problems');

export async function buildApp(options: BuildAppOptions = {}): Promise<FastifyInstance> {
  const { client, db } = await createDb(options.dbDir);

  const problems =
    options.problems !== undefined
      ? options.problems
      : await loadProblems(options.problemsDir ?? DEFAULT_PROBLEMS_DIR);

  const store = createProblemStore(problems);

  const app = Fastify({
    logger: options.logger ?? false,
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
      .send(formatErrorBody('NOT_FOUND', 'Không tìm thấy đường dẫn yêu cầu.'));
  });

  app.setErrorHandler((err, _request, reply) => {
    if (err instanceof AppError) {
      return reply.status(err.statusCode).send(formatErrorBody(err.code, err.message));
    }

    if (hasZodFastifySchemaValidationErrors(err)) {
      const first = err.validation[0];
      const detail = first?.message ? ` (${first.message})` : '';
      return reply
        .status(400)
        .send(
          formatErrorBody(
            'VALIDATION_ERROR',
            `Dữ liệu gửi lên không hợp lệ${detail}.`,
          ),
        );
    }

    const fastifyErr = err as { statusCode?: number; validation?: unknown; message?: string };
    if (fastifyErr.validation || fastifyErr.statusCode === 400) {
      return reply
        .status(400)
        .send(formatErrorBody('VALIDATION_ERROR', 'Dữ liệu gửi lên không hợp lệ.'));
    }

    if (fastifyErr.statusCode === 429) {
      return reply
        .status(429)
        .send(
          formatErrorBody(
            'RATE_LIMITED',
            'Quá nhiều yêu cầu. Vui lòng thử lại sau.',
          ),
        );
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
    await client.close();
  });

  return app;
}
