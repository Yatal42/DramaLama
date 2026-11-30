import { Hono } from 'hono';
import { z } from 'zod';

import { HttpError } from '../lib/errors';
import { readBody } from '../lib/http';
import { unlockWithCoins, walletView } from '../lib/money';
import { playbackFor } from '../lib/playback';
import { allow } from '../lib/rateLimit';
import { requireUser } from './auth';

const unlockBody = z.object({
  method: z.literal('coins'),
  idempotencyKey: z.string().min(8).max(200).optional(),
});

export const playbackRoutes = new Hono();

playbackRoutes.get('/episodes/:id/playback', async (c) => {
  const user = await requireUser(c.req.header('authorization'), c.req.raw.headers);
  return c.json(await playbackFor(user.id, c.req.param('id')));
});

playbackRoutes.post('/episodes/:id/unlock', async (c) => {
  const user = await requireUser(c.req.header('authorization'), c.req.raw.headers);
  if (!allow(`unlock:${user.id}`, 40, 60_000)) {
    throw new HttpError(429, 'rate_limited', 'Too many unlock attempts.');
  }
  const parsed = await readBody(c, unlockBody, 'Unlock with coins.');
  const idempotencyKey = c.req.header('idempotency-key') || parsed.idempotencyKey;
  if (!idempotencyKey) throw new HttpError(400, 'invalid_body', 'Send an Idempotency-Key.');
  try {
    const result = await unlockWithCoins(user.id, c.req.param('id'), idempotencyKey);
    const playback = await playbackFor(user.id, c.req.param('id'));
    return c.json({ ...result, coins: result.paidCoins + result.bonusCoins, playback });
  } catch (error) {
    if (error instanceof HttpError && error.code === 'insufficient_coins') {
      const wallet = await walletView(user.id);
      throw new HttpError(402, error.code, error.message, { ...error.details, wallet });
    }
    throw error;
  }
});

playbackRoutes.post('/ads/reward-ticket', async (c) => {
  await requireUser(c.req.header('authorization'), c.req.raw.headers);
  throw new HttpError(
    501,
    'not_configured',
    'Rewarded ads are not connected. The server will not unlock an episode from the app.',
    { missing: ['APPLOVIN_EVENT_KEY'] },
  );
});
