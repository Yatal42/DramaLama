import { drizzle as drizzleNeon, type NeonDatabase } from 'drizzle-orm/neon-serverless';
import { drizzle as drizzlePglite, type PgliteDatabase } from 'drizzle-orm/pglite';

import { readEnv, usingNeon } from '../env';
import * as schema from './schema';

export type AppDatabase = NeonDatabase<typeof schema> | PgliteDatabase<typeof schema>;

export type DatabaseHandle = {
  db: AppDatabase;
  driver: 'neon' | 'pglite';
  persistent: boolean;
};

let handlePromise: Promise<DatabaseHandle> | null = null;

export function getDatabase() {
  if (!handlePromise) handlePromise = openDatabase();
  return handlePromise;
}

async function openDatabase(): Promise<DatabaseHandle> {
  const env = readEnv();
  if (usingNeon(env)) {
    const { Pool, neonConfig } = await import('@neondatabase/serverless');
    const ws = await import('ws');
    neonConfig.webSocketConstructor = ws.default;
    const pool = new Pool({ connectionString: env.databaseUrl });
    return {
      db: drizzleNeon(pool, { schema }),
      driver: 'neon',
      persistent: true,
    };
  }
  const { PGlite } = await import('@electric-sql/pglite');
  const client = env.pgliteMemory ? new PGlite() : new PGlite('./.data/pglite');
  await client.waitReady;
  return {
    db: drizzlePglite(client, { schema }),
    driver: 'pglite',
    persistent: !env.pgliteMemory,
  };
}
