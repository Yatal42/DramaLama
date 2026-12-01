import { Hono } from 'hono';
import { z } from 'zod';

import { loadCatalog } from '../catalog/load';
import { getDatabase } from '../db/client';
import { readEnv } from '../env';
import { companionCompletion, companionLlmReady } from '../lib/companionLlm';
import { companionMessages, shapeCompanionReply } from '../lib/companionReply';
import { HttpError } from '../lib/errors';
import { readBody } from '../lib/http';
import { allow } from '../lib/rateLimit';
import { requireUser } from './auth';

const companionBody = z.object({
  memory: z.object({
    companionName: z.string().min(1).max(80),
    viewerName: z.string().max(80),
    lookSummary: z.string().max(400),
    equippedSkins: z.array(z.string().max(80)).max(40).optional(),
  }),
  facts: z
    .object({
      customerId: z.string().max(80),
      coins: z.number(),
      points: z.number(),
      vip: z.boolean(),
      watchedIds: z.array(z.string().max(80)).max(200),
    })
    .optional(),
  messages: z
    .array(
      z.object({
        role: z.enum(['companion', 'viewer']),
        text: z.string().min(1).max(4000),
      }),
    )
    .min(1)
    .max(24),
});

export const companionRoutes = new Hono();

companionRoutes.post('/companion/messages', async (c) => {
  const user = await requireUser(c.req.header('authorization'), c.req.raw.headers);
  const body = await readBody(c, companionBody, 'Send the recent messages and a short memory.');
  const env = readEnv();
  if (!companionLlmReady(env)) {
    throw new HttpError(503, 'companion_unavailable', 'The companion model is not configured.');
  }
  if (!allow(`companion:${user.id}`, 30, 60_000)) {
    throw new HttpError(429, 'rate_limited', 'Too many messages. Try again in a minute.');
  }
  const completion = companionCompletion(env);
  if (!completion) {
    throw new HttpError(503, 'companion_unavailable', 'The companion model is not configured.');
  }
  const { db } = await getDatabase();
  const shows = await loadCatalog(db);
  let raw: string;
  try {
    raw = await completion.complete(companionMessages(body, shows));
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(502, 'companion_unavailable', 'The companion model did not answer.');
  }
  return c.json(shapeCompanionReply(raw, shows));
});
