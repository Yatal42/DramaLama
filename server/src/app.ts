import { Hono } from 'hono';
import { cors } from 'hono/cors';

import { getAuth } from './auth';
import { getDatabase } from './db/client';
import { appleReady, googleReady, muxPlaybackReady, readEnv } from './env';
import { companionLlmReady } from './lib/companionLlm';
import { HttpError } from './lib/errors';
import { authRoutes } from './routes/auth';
import { catalogRoutes } from './routes/catalog';
import { companionRoutes } from './routes/companion';
import { meRoutes } from './routes/me';
import { playbackRoutes } from './routes/playback';
import { rewardRoutes } from './routes/rewards';
import { storeRoutes } from './routes/store';
import { webhookRoutes } from './routes/webhooks';

const routes = new Hono();
routes.route('/', catalogRoutes);
routes.route('/', authRoutes);
routes.route('/', meRoutes);
routes.route('/', companionRoutes);
routes.route('/', playbackRoutes);
routes.route('/', rewardRoutes);
routes.route('/', storeRoutes);
routes.route('/', webhookRoutes);

export const app = new Hono();

app.use(
  '*',
  cors({
    origin: '*',
    allowHeaders: ['Authorization', 'Content-Type', 'Idempotency-Key'],
    exposeHeaders: ['set-auth-token'],
  }),
);

app.onError((error, c) => {
  if (error instanceof HttpError) {
    return c.json({ error: error.code, message: error.message, ...(error.details ?? {}) }, error.status as 400);
  }
  console.error(error);
  return c.json({ error: 'internal', message: 'Something went wrong.' }, 500);
});

app.get('/health', async (c) => {
  const env = readEnv();
  const handle = await getDatabase();
  return c.json({
    ok: true,
    database: handle.driver,
    persistent: handle.persistent,
    productionDatabase: handle.driver === 'neon',
    authSecretConfigured: Boolean(env.betterAuthSecret),
    appleConfigured: appleReady(env),
    googleConfigured: googleReady(env),
    emailConfigured: true,
    muxPlaybackConfigured: muxPlaybackReady(env),
    muxApiConfigured: Boolean(env.muxTokenId && env.muxTokenSecret),
    revenueCatConfigured: Boolean(env.revenueCatWebhookAuthorization),
    companionLlmConfigured: companionLlmReady(env),
  });
});

app.all('/internal/auth/*', async (c) => {
  const auth = await getAuth();
  return auth.handler(c.req.raw);
});

app.route('/', routes);
app.route('/api', routes);

export async function prepareDatabase(options: { migrate: boolean; seed: boolean }) {
  if (options.migrate) {
    const { migrateDatabase } = await import('./db/migrate');
    await migrateDatabase();
  }
  if (options.seed) {
    const { seedCatalog } = await import('./seed/run');
    await seedCatalog();
  }
  return getDatabase();
}
