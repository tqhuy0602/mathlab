import { buildApp } from './app.js';
import { seedDefaultUsers } from './db/seed.js';

async function main(): Promise<void> {
  const port = Number(process.env.PORT ?? process.env.API_PORT ?? 3001);
  const host = process.env.API_HOST ?? '0.0.0.0';
  const dbDir = process.env.PGLITE_DIR ?? './data/pg';

  const app = await buildApp({
    dbDir,
    logger: true,
  });

  if (process.env.SEED_DEMO_USERS === 'true' || process.env.ADMIN_PASSWORD) {
    const { created } = await seedDefaultUsers(app.db);
    if (created.length > 0) {
      app.log.info({ created }, 'Đã tạo tài khoản mặc định cho bản triển khai');
    }
  }

  const shutdown = async () => {
    await app.close();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  await app.listen({ port, host });
}

main().catch((err) => {
  console.error('Không thể khởi động máy chủ API:', err);
  process.exit(1);
});
