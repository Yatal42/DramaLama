import { asc } from 'drizzle-orm';
import { Hono } from 'hono';

import { getDatabase } from '../db/client';
import { products } from '../db/schema';
import { readEnv } from '../env';
import { walletView } from '../lib/money';
import { requireUser } from './auth';

export const storeRoutes = new Hono();

storeRoutes.get('/store/products', async (c) => {
  const { db } = await getDatabase();
  const env = readEnv();
  const rows = await db.select().from(products).orderBy(asc(products.id));
  return c.json({
    storeLinked: Boolean(env.revenueCatSecretApiKey),
    products: rows.map((row) => ({
      id: row.id,
      storeProductId: row.storeProductId,
      type: row.type,
      title: row.title,
      priceLabel: row.priceLabel,
      coins: row.coins,
      bonusCoins: row.bonusCoins,
      firstPurchaseBonus: row.firstPurchaseBonus,
      periodDays: row.periodDays,
    })),
  });
});

storeRoutes.post('/store/restore', async (c) => {
  const user = await requireUser(c.req.header('authorization'), c.req.raw.headers);
  const env = readEnv();
  const wallet = await walletView(user.id);
  if (!env.revenueCatSecretApiKey) {
    return c.json({
      synced: false,
      missing: ['REVENUECAT_SECRET_API_KEY'],
      message: 'Restore needs RevenueCat. Nothing was granted from this device.',
      wallet,
    });
  }
  return c.json({
    synced: false,
    missing: [] as string[],
    message: 'The RevenueCat secret is set, but this server does not pull receipts yet. Balances still change only from the webhook.',
    wallet,
  });
});
