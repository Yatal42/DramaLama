import { and, desc, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';

import { getDatabase } from '../db/client';
import { episodes, likes, saves, users, watchProgress } from '../db/schema';
import { closeAccount } from '../lib/account';
import { HttpError } from '../lib/errors';
import { cursorOffset, readBody } from '../lib/http';
import { walletView } from '../lib/money';
import { rewardStatus } from '../lib/points';
import { identity, requireUser } from './auth';

const profileBody = z.object({
  displayName: z.string().min(1).max(80).optional(),
  email: z.string().max(200).optional(),
  ageConfirmed: z.boolean().optional(),
  matureFilter: z.boolean().optional(),
  autoUnlock: z.boolean().optional(),
  notificationsEnabled: z.boolean().optional(),
});

const progressBody = z.object({
  seriesId: z.string().min(1),
  episodeId: z.string().min(1),
  positionSec: z.number().min(0),
  completed: z.boolean().optional(),
});

const flagBody = z.object({
  saved: z.boolean().optional(),
  liked: z.boolean().optional(),
});

export const meRoutes = new Hono();

meRoutes.get('/me', async (c) => {
  const user = await requireUser(c.req.header('authorization'), c.req.raw.headers);
  const body = await identity(user.id);
  return c.json(body.user);
});

meRoutes.patch('/me', async (c) => {
  const user = await requireUser(c.req.header('authorization'), c.req.raw.headers);
  const patch = await readBody(c, profileBody, 'Profile update was not valid.');
  if (patch.email && patch.email.length > 0 && !patch.email.includes('@')) {
    throw new HttpError(400, 'invalid_body', 'Enter an email address with an @.');
  }
  const { db } = await getDatabase();
  try {
    await db
      .update(users)
      .set({
        name: patch.displayName?.trim() || user.name,
        email: patch.email && patch.email.length > 0 ? patch.email.trim() : user.email,
        ageConfirmed: patch.ageConfirmed ?? user.ageConfirmed,
        matureFilter: patch.matureFilter ?? user.matureFilter,
        autoUnlock: patch.autoUnlock ?? user.autoUnlock,
        notificationsEnabled: patch.notificationsEnabled ?? user.notificationsEnabled,
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id));
  } catch {
    throw new HttpError(409, 'email_taken', 'That email is already used.');
  }
  const body = await identity(user.id);
  return c.json(body.user);
});

meRoutes.delete('/me', async (c) => {
  const user = await requireUser(c.req.header('authorization'), c.req.raw.headers);
  await closeAccount(user.id);
  return c.json({ ok: true, deleted: true });
});

meRoutes.get('/me/wallet', async (c) => {
  const user = await requireUser(c.req.header('authorization'), c.req.raw.headers);
  const wallet = await walletView(user.id);
  const rewards = await rewardStatus(user.id, c.req.query('localDate'));
  return c.json({ ...wallet, ...rewards });
});

meRoutes.get('/me/transactions', async (c) => {
  const user = await requireUser(c.req.header('authorization'), c.req.raw.headers);
  const wallet = await walletView(user.id);
  const start = cursorOffset(c.req.query('cursor'));
  const page = wallet.transactions.slice(start, start + 30);
  return c.json({
    items: page,
    nextCursor: start + page.length < wallet.transactions.length ? String(start + page.length) : null,
  });
});

meRoutes.get('/me/progress', async (c) => {
  const user = await requireUser(c.req.header('authorization'), c.req.raw.headers);
  const { db } = await getDatabase();
  const rows = await db
    .select()
    .from(watchProgress)
    .where(eq(watchProgress.userId, user.id))
    .orderBy(desc(watchProgress.updatedAt));
  return c.json({
    entries: rows.map((row) => ({
      seriesId: row.seriesId,
      episodeId: row.episodeId,
      positionSec: row.positionSec,
      completed: row.completed,
      updatedAt: row.updatedAt.getTime(),
    })),
  });
});

meRoutes.put('/me/progress', async (c) => {
  const user = await requireUser(c.req.header('authorization'), c.req.raw.headers);
  const body = await readBody(c, progressBody, 'Progress needs a series, episode, and position.');
  const { db } = await getDatabase();
  const [episode] = await db.select().from(episodes).where(eq(episodes.id, body.episodeId));
  if (!episode || episode.seriesId !== body.seriesId) throw new HttpError(404, 'not_found', 'Episode not found.');
  const now = new Date();
  await db
    .insert(watchProgress)
    .values({
      userId: user.id,
      seriesId: body.seriesId,
      episodeId: body.episodeId,
      positionSec: body.positionSec,
      completed: body.completed ?? false,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [watchProgress.userId, watchProgress.seriesId],
      set: {
        episodeId: body.episodeId,
        positionSec: body.positionSec,
        completed: body.completed ?? false,
        updatedAt: now,
      },
    });
  return c.json({ ok: true });
});

meRoutes.get('/me/saves', async (c) => {
  const user = await requireUser(c.req.header('authorization'), c.req.raw.headers);
  const { db } = await getDatabase();
  const rows = await db.select().from(saves).where(eq(saves.userId, user.id)).orderBy(desc(saves.createdAt));
  return c.json({ seriesIds: rows.map((row) => row.seriesId) });
});

meRoutes.put('/me/saves/:seriesId', async (c) => {
  const user = await requireUser(c.req.header('authorization'), c.req.raw.headers);
  const parsed = flagBody.safeParse(await c.req.json().catch(() => ({})));
  const saved = parsed.success ? (parsed.data.saved ?? true) : true;
  const seriesId = c.req.param('seriesId');
  const { db } = await getDatabase();
  if (saved) {
    await db.insert(saves).values({ userId: user.id, seriesId }).onConflictDoNothing();
  } else {
    await db.delete(saves).where(and(eq(saves.userId, user.id), eq(saves.seriesId, seriesId)));
  }
  return c.json({ seriesId, saved });
});

meRoutes.get('/me/likes', async (c) => {
  const user = await requireUser(c.req.header('authorization'), c.req.raw.headers);
  const { db } = await getDatabase();
  const rows = await db.select().from(likes).where(eq(likes.userId, user.id)).orderBy(desc(likes.createdAt));
  return c.json({ episodeIds: rows.map((row) => row.episodeId) });
});

meRoutes.put('/me/likes/:id', async (c) => {
  const user = await requireUser(c.req.header('authorization'), c.req.raw.headers);
  const parsed = flagBody.safeParse(await c.req.json().catch(() => ({})));
  const liked = parsed.success ? (parsed.data.liked ?? true) : true;
  const episodeId = c.req.param('id');
  const { db } = await getDatabase();
  const [episode] = await db.select().from(episodes).where(eq(episodes.id, episodeId));
  if (!episode) throw new HttpError(404, 'not_found', 'Episode not found.');
  if (liked) {
    await db.insert(likes).values({ userId: user.id, episodeId }).onConflictDoNothing();
  } else {
    await db.delete(likes).where(and(eq(likes.userId, user.id), eq(likes.episodeId, episodeId)));
  }
  return c.json({ episodeId, liked });
});
