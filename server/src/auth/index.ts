import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { anonymous, bearer } from 'better-auth/plugins';
import { eq } from 'drizzle-orm';

import { getDatabase } from '../db/client';
import { accounts, sessions, users, verifications, wallets } from '../db/schema';
import { appleReady, googleReady, readEnv } from '../env';
import { moveGuestData } from '../lib/account';
import { newCustomerId } from '../lib/ids';
import { grantWelcome } from '../lib/money';

let authPromise: ReturnType<typeof createAuth> | null = null;

export function getAuth() {
  if (!authPromise) authPromise = createAuth();
  return authPromise;
}

async function createAuth() {
  const env = readEnv();
  const { db } = await getDatabase();
  const secret = env.betterAuthSecret || 'dev-only-secret-not-for-production';
  const socialProviders: Record<string, { clientId: string; clientSecret: string; appBundleIdentifier?: string }> = {};
  if (appleReady(env)) {
    socialProviders.apple = {
      clientId: env.appleClientId,
      clientSecret: env.appleClientSecret,
      appBundleIdentifier: env.appleBundleId,
    };
  }
  if (googleReady(env)) {
    socialProviders.google = {
      clientId: env.googleClientId,
      clientSecret: env.googleClientSecret,
    };
  }

  return betterAuth({
    secret,
    baseURL: env.betterAuthUrl,
    basePath: '/internal/auth',
    trustedOrigins: ['dramalama://', 'http://localhost:8081', 'http://localhost:19006', env.betterAuthUrl],
    database: drizzleAdapter(db, {
      provider: 'pg',
      camelCase: true,
      schema: {
        user: users,
        session: sessions,
        account: accounts,
        verification: verifications,
      },
    }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
    },
    socialProviders,
    session: {
      expiresIn: 60 * 60 * 24 * 60,
      updateAge: 60 * 60 * 24,
    },
    user: {
      additionalFields: {
        customerId: { type: 'string', required: true, input: false },
        country: { type: 'string', required: false, input: false },
        timeZone: { type: 'string', required: false, input: false },
        ageConfirmed: { type: 'boolean', required: false, defaultValue: false, input: false },
        matureFilter: { type: 'boolean', required: false, defaultValue: false, input: false },
        autoUnlock: { type: 'boolean', required: false, defaultValue: false, input: false },
        notificationsEnabled: { type: 'boolean', required: false, defaultValue: true, input: false },
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => ({
            data: {
              ...user,
              customerId: typeof user.customerId === 'string' && user.customerId ? user.customerId : newCustomerId(),
            },
          }),
          after: async (user) => {
            const handle = await getDatabase();
            await handle.db
              .insert(wallets)
              .values({ userId: user.id, paidCoins: 0, bonusCoins: 0, points: 0 })
              .onConflictDoNothing();
            await grantWelcome(user.id);
          },
        },
      },
    },
    plugins: [
      anonymous({
        emailDomainName: 'guest.dramalama.invalid',
        generateName: () => 'Guest viewer',
        onLinkAccount: async ({ anonymousUser, newUser }) => {
          await moveGuestData(anonymousUser.user.id, newUser.user.id);
        },
      }),
      bearer(),
    ],
  });
}

export async function createSessionFor(userId: string) {
  const auth = await getAuth();
  const context = await auth.$context;
  return context.internalAdapter.createSession(userId);
}

export async function userById(userId: string) {
  const { db } = await getDatabase();
  const [row] = await db.select().from(users).where(eq(users.id, userId));
  return row;
}
