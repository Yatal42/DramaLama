import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { migrate as migrateNeon } from 'drizzle-orm/neon-serverless/migrator';
import { migrate as migratePglite } from 'drizzle-orm/pglite/migrator';

import { getDatabase } from './client';

const migrationsFolder = fileURLToPath(new URL('../../drizzle', import.meta.url));

export async function migrateDatabase() {
  const handle = await getDatabase();
  if (handle.driver === 'neon') {
    await migrateNeon(handle.db as unknown as Parameters<typeof migrateNeon>[0], { migrationsFolder });
  } else {
    await migratePglite(handle.db as unknown as Parameters<typeof migratePglite>[0], { migrationsFolder });
  }
  return handle;
}

const entry = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (entry.endsWith(`${path.sep}migrate.ts`) || entry.endsWith(`${path.sep}migrate.js`)) {
  migrateDatabase()
    .then((handle) => {
      console.log(`Migrated ${handle.driver} database.`);
    })
    .catch((error: unknown) => {
      console.error(error);
      process.exitCode = 1;
    });
}
