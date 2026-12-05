import { Hono } from 'hono';
import { z } from 'zod';

import { HttpError } from '../lib/errors';
import { readBody } from '../lib/http';
import { grantAdReward, unlockWithCoins, walletView } from '../lib/money';
import { resolvePlayDate } from '../lib/points';
import { playbackFor } from '../lib/playback';
import { allow } from '../lib/rateLimit';
import { requireUser } from './auth';

const unlockBody = z.object({
  method: z.literal('coins'),
  idempotencyKey: z.string().min(8).max(200).optional(),
});

const adBody = z.object({
  episodeId: z.string().min(1).max(200),
  localDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  idempotencyKey: z.string().min(8).max(200),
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
  const user = await requireUser(c.req.header('authorization'), c.req.raw.headers);
  const body = await readBody(c, adBody, 'Choose an episode.');
  const result = await grantAdReward(user.id, body.episodeId, resolvePlayDate(body.localDate), body.idempotencyKey);
  return c.json(result);
});
