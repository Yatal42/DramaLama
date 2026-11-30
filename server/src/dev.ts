import { serve } from '@hono/node-server';

import { app, prepareDatabase } from './app';
import { readEnv } from './env';

const env = readEnv();
const handle = await prepareDatabase({ migrate: true, seed: true });
console.log(
  handle.driver === 'neon'
    ? 'Database: Neon'
    : 'Database: embedded Postgres for local development. Set DATABASE_URL to a Neon connection string before launch.',
);
if (!env.betterAuthSecret) {
  console.log('Auth secret: missing BETTER_AUTH_SECRET. Guest sessions work locally and are not production.');
}

serve({ fetch: app.fetch, port: env.port }, (info) => {
  console.log(`DramaLama API http://localhost:${info.port}`);
});
