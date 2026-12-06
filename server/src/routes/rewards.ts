import { Hono } from 'hono';
import { z } from 'zod';

import { readBody } from '../lib/http';
import { dismissWelcome, grantSeriesCommentCoins } from '../lib/money';
import { buySkin, checkIn, claimMission, equipSkin, resolvePlayDate, rewardEpisode, skinsView } from '../lib/points';
import { requireUser } from './auth';

const dayBody = z.object({
  localDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  offsetMinutes: z.number().int().min(-840).max(840).optional(),
});

export const rewardRoutes = new Hono();

rewardRoutes.post('/me/checkin', async (c) => {
  const user = await requireUser(c.req.header('authorization'), c.req.raw.headers);
  const body = await readBody(c, dayBody, 'Check-in was not valid.');
  return c.json(await checkIn(user.id, resolvePlayDate(body.localDate)));
});

rewardRoutes.post('/me/missions/:id/claim', async (c) => {
  const user = await requireUser(c.req.header('authorization'), c.req.raw.headers);
  const body = await readBody(c, dayBody, 'Mission claim was not valid.');
  return c.json(
    await claimMission(user.id, c.req.param('id'), resolvePlayDate(body.localDate), body.offsetMinutes ?? 0),
  );
});

rewardRoutes.post('/me/welcome/dismiss', async (c) => {
  const user = await requireUser(c.req.header('authorization'), c.req.raw.headers);
  await dismissWelcome(user.id);
  return c.json({ ok: true });
});

rewardRoutes.post('/me/series/:id/comment-reward', async (c) => {
  const user = await requireUser(c.req.header('authorization'), c.req.raw.headers);
  return c.json(await grantSeriesCommentCoins(user.id, c.req.param('id')));
});

rewardRoutes.post('/me/episodes/:id/reward', async (c) => {
  const user = await requireUser(c.req.header('authorization'), c.req.raw.headers);
  return c.json(await rewardEpisode(user.id, c.req.param('id')));
});

rewardRoutes.get('/me/skins', async (c) => {
  const user = await requireUser(c.req.header('authorization'), c.req.raw.headers);
  return c.json(await skinsView(user.id));
});

rewardRoutes.post('/me/skins/:id/buy', async (c) => {
  const user = await requireUser(c.req.header('authorization'), c.req.raw.headers);
  return c.json(await buySkin(user.id, c.req.param('id')));
});

rewardRoutes.post('/me/skins/:id/equip', async (c) => {
  const user = await requireUser(c.req.header('authorization'), c.req.raw.headers);
  return c.json(await equipSkin(user.id, c.req.param('id'), true));
});

rewardRoutes.post('/me/skins/:id/unequip', async (c) => {
  const user = await requireUser(c.req.header('authorization'), c.req.raw.headers);
  return c.json(await equipSkin(user.id, c.req.param('id'), false));
});
