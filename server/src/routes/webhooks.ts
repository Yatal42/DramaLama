import { timingSafeEqual } from 'node:crypto';

import { Hono } from 'hono';

import { readEnv } from '../env';
import { HttpError } from '../lib/errors';
import { applyStoreEvent, type StoreEvent } from '../lib/money';

export const webhookRoutes = new Hono();

webhookRoutes.post('/webhooks/revenuecat', async (c) => {
  const env = readEnv();
  if (!env.revenueCatWebhookAuthorization) {
    throw new HttpError(503, 'not_configured', 'RevenueCat webhooks are not configured. No coins were granted.', {
      missing: ['REVENUECAT_WEBHOOK_AUTHORIZATION'],
    });
  }
  const header = c.req.header('authorization');
  if (!authorized(header, env.revenueCatWebhookAuthorization)) {
    throw new HttpError(401, 'invalid_signature', 'RevenueCat signature did not match.');
  }
  const body = (await c.req.json().catch(() => null)) as { event?: StoreEvent } | null;
  if (!body?.event) throw new HttpError(400, 'invalid_body', 'RevenueCat event is missing.');
  const result = await applyStoreEvent(body.event, body);
  return c.json({ ok: true, ...result });
});

webhookRoutes.post('/webhooks/applovin-reward', async (c) => {
  throw new HttpError(501, 'not_configured', 'AppLovin reward callbacks are not connected. No bonus coins were granted.', {
    missing: ['APPLOVIN_EVENT_KEY'],
  });
});

function authorized(header: string | undefined, secret: string) {
  if (!header) return false;
  const candidates = [header, header.replace(/^Bearer\s+/i, '')];
  return candidates.some((value) => {
    const left = Buffer.from(value);
    const right = Buffer.from(secret);
    return left.length === right.length && timingSafeEqual(left, right);
  });
}
