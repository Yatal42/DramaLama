import { eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';

import { createSessionFor, getAuth, userById } from '../auth';
import { getDatabase } from '../db/client';
import { devices, users } from '../db/schema';
import { appleReady, googleReady, readEnv } from '../env';
import { providersFor, publicEmail } from '../lib/account';
import { HttpError } from '../lib/errors';
import { readBody } from '../lib/http';
import { allow } from '../lib/rateLimit';

const guestBody = z.object({
  deviceId: z.string().min(8).max(128),
  platform: z.enum(['ios', 'android', 'web']).default('ios'),
  appVersion: z.string().max(32).optional(),
  forceNew: z.boolean().optional(),
});

const linkBody = z.object({
  provider: z.enum(['apple', 'google', 'email']),
  idToken: z.string().min(1).optional(),
  email: z.string().min(3).max(200).optional(),
  password: z.string().min(8).max(128).optional(),
  name: z.string().max(80).optional(),
});

export const authRoutes = new Hono();

authRoutes.post('/auth/guest', async (c) => {
  const ip = c.req.header('x-forwarded-for') ?? 'local';
  if (!allow(`guest:${ip}`, 30, 60_000)) {
    throw new HttpError(429, 'rate_limited', 'Too many guest accounts from this network.');
  }
  const body = await readBody(c, guestBody, 'Send a deviceId.');
  const { db } = await getDatabase();
  const [device] = await db.select().from(devices).where(eq(devices.id, body.deviceId));
  if (device && !body.forceNew) {
    const existing = await userById(device.userId);
    if (existing && !existing.deletedAt) {
      const session = await createSessionFor(existing.id);
      await db
        .update(devices)
        .set({
          lastSeenAt: new Date(),
          platform: body.platform,
          appVersion: body.appVersion ?? null,
        })
        .where(eq(devices.id, device.id));
      return c.json(await identity(existing.id, session.token));
    }
  }
  const auth = await getAuth();
  const created = await auth.api.signInAnonymous({ headers: c.req.raw.headers });
  await db
    .insert(devices)
    .values({
      id: body.deviceId,
      userId: created.user.id,
      platform: body.platform,
      appVersion: body.appVersion ?? null,
      lastSeenAt: new Date(),
    })
    .onConflictDoUpdate({
      target: devices.id,
      set: { userId: created.user.id, platform: body.platform, appVersion: body.appVersion ?? null, lastSeenAt: new Date() },
    });
  if (created.user.name !== 'Guest viewer') {
    await db.update(users).set({ name: 'Guest viewer' }).where(eq(users.id, created.user.id));
  }
  return c.json(await identity(created.user.id, created.token));
});

authRoutes.post('/auth/link', async (c) => {
  const body = await readBody(c, linkBody, 'Say which provider to link.');
  const auth = await getAuth();
  const current = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!current) throw new HttpError(401, 'unauthorized', 'Start a guest session before linking.');
  if (body.provider === 'email') {
    if (!body.email || !body.email.includes('@') || !body.password) {
      throw new HttpError(400, 'invalid_body', 'Email linking needs an email and a password of at least 8 characters.');
    }
    const result = await auth.api.signUpEmail({
      body: { email: body.email, password: body.password, name: body.name?.trim() || 'DramaLama viewer' },
      headers: c.req.raw.headers,
    });
    const token = 'token' in result && typeof result.token === 'string' ? result.token : undefined;
    return c.json(await identity(result.user.id, token));
  }
  const env = readEnv();
  const missing =
    body.provider === 'apple'
      ? [
          !env.appleClientId ? 'APPLE_CLIENT_ID' : '',
          !env.appleClientSecret ? 'APPLE_CLIENT_SECRET' : '',
          !env.appleBundleId ? 'APPLE_APP_BUNDLE_ID' : '',
        ].filter(Boolean)
      : [!env.googleClientId ? 'GOOGLE_CLIENT_ID' : '', !env.googleClientSecret ? 'GOOGLE_CLIENT_SECRET' : ''].filter(
          Boolean,
        );
  if (missing.length || (body.provider === 'apple' ? !appleReady(env) : !googleReady(env))) {
    throw new HttpError(501, 'provider_not_configured', `${body.provider} sign-in is not configured.`, { missing });
  }
  if (!body.idToken) throw new HttpError(400, 'invalid_body', 'Send the provider idToken.');
  const result = await auth.api.signInSocial({
    body: {
      provider: body.provider,
      disableRedirect: true,
      idToken: { token: body.idToken },
      callbackURL: 'dramalama://',
    },
    headers: c.req.raw.headers,
  });
  if (!('user' in result) || !result.user) {
    throw new HttpError(502, 'provider_failed', 'The provider did not return an account.');
  }
  return c.json(await identity(result.user.id, 'token' in result ? result.token : undefined));
});

authRoutes.post('/auth/sign-out', async (c) => {
  const auth = await getAuth();
  await auth.api.signOut({ headers: c.req.raw.headers });
  return c.json({ ok: true });
});

export async function identity(userId: string, token?: string) {
  const { db } = await getDatabase();
  const row = await userById(userId);
  if (!row || row.deletedAt) throw new HttpError(401, 'unauthorized', 'This account is closed.');
  const providers = await providersFor(db, row.id);
  return {
    token: token ?? null,
    customerId: row.customerId,
    user: {
      id: row.id,
      customerId: row.customerId,
      displayName: row.name,
      email: publicEmail(row.email),
      avatarUrl: row.image,
      isGuest: providers.length === 0,
      providers,
      ageConfirmed: row.ageConfirmed,
      matureFilter: row.matureFilter,
      autoUnlock: row.autoUnlock,
      notificationsEnabled: row.notificationsEnabled,
    },
  };
}

export async function requireUser(authorization: string | undefined, headers: Headers) {
  if (!authorization) throw new HttpError(401, 'unauthorized', 'Sign in as a guest first.');
  const auth = await getAuth();
  const session = await auth.api.getSession({ headers });
  if (!session) throw new HttpError(401, 'unauthorized', 'Sign in as a guest first.');
  const row = await userById(session.user.id);
  if (!row || row.deletedAt) throw new HttpError(401, 'unauthorized', 'This account is closed.');
  return row;
}
