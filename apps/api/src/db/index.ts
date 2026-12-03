import fs from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { drizzle, type PgliteDatabase } from 'drizzle-orm/pglite';
import * as schema from './schema.js';
import { runMigrations } from './migrate.js';

export type Database = PgliteDatabase<typeof schema>;

export interface DbContext {
  client: PGlite;
  db: Database;
}

export async function createDb(dbDir?: string): Promise<DbContext> {
  if (dbDir && dbDir !== ':memory:' && !dbDir.startsWith('memory://')) {
    fs.mkdirSync(dbDir, { recursive: true });
  }
  const client = dbDir && dbDir !== ':memory:' ? new PGlite(dbDir) : new PGlite();
  await client.waitReady;
  await runMigrations(client);
  const db = drizzle(client, { schema });
  return { client, db };
}
