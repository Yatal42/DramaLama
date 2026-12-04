import { and, desc, eq, or } from 'drizzle-orm';

import { getDatabase } from '../db/client';
import {
  entitlements,
  episodes,
  ledgerEntries,
  products,
  purchases,
  series,
  subscriptions,
  wallets,
} from '../db/schema';
import {
  episodeCoinPrice,
  seriesCommentCoinCap,
  seriesCommentCoins,
  seriesCommentSeriesCap,
  welcomeCoins,
} from '../../../lib/rewards';
import { HttpError } from './errors';
import { newId } from './ids';
import { shopSkin } from './skins';

type Tx = Parameters<Parameters<Awaited<ReturnType<typeof getDatabase>>['db']['transaction']>[0]>[0];

export type WalletView = {
  paidCoins: number;
  bonusCoins: number;
  coins: number;
  points: number;
  vipActive: boolean;
  vipUntil: string | null;
  vipPlan: string | null;
  unlocked: string[];
  welcomePopupPending: boolean;
  commentSeriesRewarded: number;
  transactions: Array<{ id: string; title: string; amount: number; currency: 'coins' | 'points'; at: number }>;
};

export function vipFrom(row: { status: string; periodEnd: Date; productId: string } | undefined, planTitle: string | null) {
  if (!row) return { vipActive: false, vipUntil: null as string | null, vipPlan: null as string | null };
  const active = (row.status === 'active' || row.status === 'canceled') && row.periodEnd.getTime() > Date.now();
  return {
    vipActive: active,
    vipUntil: active ? row.periodEnd.toISOString() : null,
    vipPlan: active ? planTitle : null,
  };
}

export async function walletView(userId: string): Promise<WalletView> {
  const { db } = await getDatabase();
  const [wallet] = await db.select().from(wallets).where(eq(wallets.userId, userId));
  const [subscription] = await db.select().from(subscriptions).where(eq(subscriptions.userId, userId));
  const product = subscription
    ? (await db.select().from(products).where(eq(products.id, subscription.productId)))[0]
    : undefined;
  const owned = await db.select().from(entitlements).where(eq(entitlements.userId, userId));
  const commentGrants = await db
    .select({ id: ledgerEntries.id })
    .from(ledgerEntries)
    .where(and(eq(ledgerEntries.userId, userId), eq(ledgerEntries.reason, 'series_comment')));
  const entries = await db
    .select()
    .from(ledgerEntries)
    .where(eq(ledgerEntries.userId, userId))
    .orderBy(desc(ledgerEntries.createdAt))
    .limit(60);
  const vip = vipFrom(subscription, product?.title ?? null);
  const paidCoins = wallet?.paidCoins ?? 0;
  const bonusCoins = wallet?.bonusCoins ?? 0;
  return {
    paidCoins,
    bonusCoins,
    coins: paidCoins + bonusCoins,
    points: wallet?.points ?? 0,
    ...vip,
    unlocked: owned.map((row) => row.episodeId),
    welcomePopupPending: wallet?.welcomePopupPending ?? false,
    commentSeriesRewarded: commentGrants.length,
    transactions: entries
      .filter((entry) => entry.currency === 'coins_paid' || entry.currency === 'coins_bonus' || entry.currency === 'points')
      .map((entry) => ({
        id: entry.id,
        title: ledgerTitle(entry.reason, entry.refId),
        amount: entry.amount,
        currency: entry.currency === 'points' ? ('points' as const) : ('coins' as const),
        at: entry.createdAt.getTime(),
      })),
  };
}

export async function grantWelcome(userId: string) {
  const { db } = await getDatabase();
  await db.transaction(async (tx) => {
    const key = `welcome:${userId}`;
    const [existing] = await tx
      .select({ id: ledgerEntries.id })
      .from(ledgerEntries)
      .where(eq(ledgerEntries.idempotencyKey, key));
    const [wallet] = await tx.select().from(wallets).where(eq(wallets.userId, userId)).for('update');
    if (!wallet || existing) return;
    await tx.insert(ledgerEntries).values({
      id: newId(),
      userId,
      currency: 'coins_bonus',
      amount: welcomeCoins,
      reason: 'welcome',
      refType: 'user',
      refId: userId,
      idempotencyKey: key,
      createdAt: new Date(),
    });
    await tx
      .update(wallets)
      .set({ bonusCoins: wallet.bonusCoins + welcomeCoins, welcomePopupPending: true })
      .where(eq(wallets.userId, userId));
  });
}

export async function dismissWelcome(userId: string) {
  const { db } = await getDatabase();
  await db.update(wallets).set({ welcomePopupPending: false }).where(eq(wallets.userId, userId));
}

export async function grantSeriesCommentCoins(userId: string, seriesId: string) {
  const { db } = await getDatabase();
  const [show] = await db.select().from(series).where(eq(series.id, seriesId));
  if (!show || show.status !== 'live') throw new HttpError(404, 'not_found', 'Series not found.');
  try {
    return await db.transaction(async (tx) => {
      const [wallet] = await tx.select().from(wallets).where(eq(wallets.userId, userId)).for('update');
      if (!wallet) throw new HttpError(409, 'wallet_missing', 'Wallet is missing.');
      const coins = wallet.paidCoins + wallet.bonusCoins;
      const grants = await tx
        .select({ id: ledgerEntries.id, key: ledgerEntries.idempotencyKey })
        .from(ledgerEntries)
        .where(and(eq(ledgerEntries.userId, userId), eq(ledgerEntries.reason, 'series_comment')));
      const key = `series-comment:${userId}:${seriesId}`;
      if (grants.some((row) => row.key === key)) {
        return { earned: 0, coins, capped: false, seriesId, commentSeriesRewarded: grants.length };
      }
      if (grants.length >= seriesCommentSeriesCap || grants.length * seriesCommentCoins >= seriesCommentCoinCap) {
        return { earned: 0, coins, capped: true, seriesId, commentSeriesRewarded: grants.length };
      }
      await tx.insert(ledgerEntries).values({
        id: newId(),
        userId,
        currency: 'coins_bonus',
        amount: seriesCommentCoins,
        reason: 'series_comment',
        refType: 'series',
        refId: seriesId,
        idempotencyKey: key,
        createdAt: new Date(),
      });
      const bonusCoins = wallet.bonusCoins + seriesCommentCoins;
      await tx.update(wallets).set({ bonusCoins }).where(eq(wallets.userId, userId));
      return {
        earned: seriesCommentCoins,
        coins: wallet.paidCoins + bonusCoins,
        capped: false,
        seriesId,
        commentSeriesRewarded: grants.length + 1,
      };
    });
  } catch (error) {
    if (!isUniqueError(error)) throw error;
    const [wallet] = await db.select().from(wallets).where(eq(wallets.userId, userId));
    const grants = await db
      .select({ id: ledgerEntries.id })
      .from(ledgerEntries)
      .where(and(eq(ledgerEntries.userId, userId), eq(ledgerEntries.reason, 'series_comment')));
    return {
      earned: 0,
      coins: (wallet?.paidCoins ?? 0) + (wallet?.bonusCoins ?? 0),
      capped: grants.length >= seriesCommentSeriesCap,
      seriesId,
      commentSeriesRewarded: grants.length,
    };
  }
}

function isUniqueError(error: unknown) {
  if (!error || typeof error !== 'object') return false;
  const record = error as { code?: string; message?: string; cause?: { code?: string; message?: string } };
  const code = record.code ?? record.cause?.code;
  const message = `${record.message ?? ''} ${record.cause?.message ?? ''}`.toLowerCase();
  return code === '23505' || message.includes('duplicate');
}

function ledgerTitle(reason: string, refId: string | null) {
  if (reason === 'purchase') return 'Coin purchase';
  if (reason === 'unlock') return 'Episode unlock';
  if (reason === 'refund') return 'Refund';
  if (reason === 'ad') return 'Ad reward';
  if (reason === 'admin') return 'Adjustment';
  if (reason === 'welcome') return 'Welcome gift';
  if (reason === 'series_comment') return 'Comment';
  if (reason === 'checkin') return 'Daily check-in';
  if (reason === 'mission') {
    if (refId === 'checkin') return 'Show up today';
    if (refId === 'comment') return 'Drop a comment';
    if (refId === 'series') return 'Sample 2 series today';
    return 'Mission';
  }
  if (reason === 'episode_finish') return 'Episode finished';
  if (reason === 'skin') return (refId ? shopSkin(refId)?.name : undefined) ?? 'Skin';
  return reason;
}

async function episodePrice(tx: Tx, episodeId: string) {
  const [episode] = await tx.select().from(episodes).where(eq(episodes.id, episodeId));
  if (!episode) throw new HttpError(404, 'not_found', 'Episode not found.');
  const [show] = await tx.select().from(series).where(eq(series.id, episode.seriesId));
  if (!show || show.status !== 'live') throw new HttpError(404, 'not_found', 'Episode not found.');
  const free = episode.number <= show.freeEpisodeCount;
  return { episode, show, price: episodeCoinPrice, free };
}

async function hasVip(tx: Tx, userId: string) {
  const [subscription] = await tx.select().from(subscriptions).where(eq(subscriptions.userId, userId));
  return vipFrom(subscription, null).vipActive;
}

export async function unlockWithCoins(userId: string, episodeId: string, idempotencyKey: string) {
  const { db } = await getDatabase();
  return db.transaction(async (tx) => {
    const replay = await tx
      .select()
      .from(ledgerEntries)
      .where(
        or(
          eq(ledgerEntries.idempotencyKey, `${idempotencyKey}:bonus`),
          eq(ledgerEntries.idempotencyKey, `${idempotencyKey}:paid`),
        ),
      );
    const priced = await episodePrice(tx, episodeId);
    const [wallet] = await tx.select().from(wallets).where(eq(wallets.userId, userId)).for('update');
    if (!wallet) throw new HttpError(409, 'wallet_missing', 'Wallet is missing.');
    const [owned] = await tx
      .select()
      .from(entitlements)
      .where(and(eq(entitlements.userId, userId), eq(entitlements.episodeId, episodeId)));
    const vip = await hasVip(tx, userId);
    if (replay.length || owned || priced.free || vip) {
      return {
        unlocked: true,
        charged: 0,
        paidCoins: wallet.paidCoins,
        bonusCoins: wallet.bonusCoins,
        price: priced.price,
      };
    }
    if (wallet.paidCoins + wallet.bonusCoins < priced.price) {
      throw new HttpError(402, 'insufficient_coins', 'Not enough coins.', {
        price: priced.price,
        coins: wallet.paidCoins + wallet.bonusCoins,
      });
    }
    let remaining = priced.price;
    const bonusSpend = Math.min(wallet.bonusCoins, remaining);
    remaining -= bonusSpend;
    const paidSpend = remaining;
    const now = new Date();
    let ledgerId: string | null = null;
    if (bonusSpend > 0) {
      ledgerId = newId();
      await tx.insert(ledgerEntries).values({
        id: ledgerId,
        userId,
        currency: 'coins_bonus',
        amount: -bonusSpend,
        reason: 'unlock',
        refType: 'episode',
        refId: episodeId,
        idempotencyKey: `${idempotencyKey}:bonus`,
        createdAt: now,
      });
    }
    if (paidSpend > 0) {
      const id = newId();
      ledgerId = ledgerId ?? id;
      await tx.insert(ledgerEntries).values({
        id,
        userId,
        currency: 'coins_paid',
        amount: -paidSpend,
        reason: 'unlock',
        refType: 'episode',
        refId: episodeId,
        idempotencyKey: `${idempotencyKey}:paid`,
        createdAt: now,
      });
    }
    await tx.insert(entitlements).values({
      id: newId(),
      userId,
      episodeId,
      source: 'coins',
      ledgerEntryId: ledgerId,
      createdAt: now,
    });
    const paidCoins = wallet.paidCoins - paidSpend;
    const bonusCoins = wallet.bonusCoins - bonusSpend;
    await tx.update(wallets).set({ paidCoins, bonusCoins }).where(eq(wallets.userId, userId));
    return { unlocked: true, charged: priced.price, paidCoins, bonusCoins, price: priced.price };
  });
}

export async function grantAdUnlock(userId: string, episodeId: string) {
  const { db } = await getDatabase();
  try {
    return await db.transaction(async (tx) => {
    const priced = await episodePrice(tx, episodeId);
    const [owned] = await tx
      .select()
      .from(entitlements)
      .where(and(eq(entitlements.userId, userId), eq(entitlements.episodeId, episodeId)));
    const vip = await hasVip(tx, userId);
    if (owned || priced.free || vip) {
      return {
        unlocked: true,
        episodeId,
        source: owned?.source ?? (vip ? 'vip' : 'free'),
      };
    }
    await tx.insert(entitlements).values({
      id: newId(),
      userId,
      episodeId,
      source: 'ad',
      ledgerEntryId: null,
      createdAt: new Date(),
    });
    return { unlocked: true, episodeId, source: 'ad' as const };
    });
  } catch (error) {
    if (!isUniqueError(error)) throw error;
    return { unlocked: true, episodeId, source: 'ad' as const };
  }
}

export type StoreEvent = {
  type?: string;
  id?: string;
  app_user_id?: string;
  product_id?: string;
  transaction_id?: string;
  original_transaction_id?: string;
  price?: number;
  currency?: string;
  store?: string;
  expiration_at_ms?: number;
};

export async function applyStoreEvent(event: StoreEvent, raw: unknown) {
  const userId = event.app_user_id?.trim() ?? '';
  const productKey = event.product_id?.trim() ?? '';
  const transactionId = (event.transaction_id || event.original_transaction_id || event.id || '').trim();
  if (!userId || !productKey || !transactionId) {
    return { applied: false, ignored: true, reason: 'incomplete_event' as const };
  }
  const { db } = await getDatabase();
  return db.transaction(async (tx) => {
    const [userWallet] = await tx.select().from(wallets).where(eq(wallets.userId, userId)).for('update');
    if (!userWallet) return { applied: false, ignored: true, reason: 'unknown_user' as const };
    const [product] = await tx
      .select()
      .from(products)
      .where(or(eq(products.storeProductId, productKey), eq(products.id, productKey)));
    if (!product) return { applied: false, ignored: true, reason: 'unknown_product' as const };
    const type = event.type ?? '';
    if (type === 'CANCELLATION') {
      await tx
        .update(subscriptions)
        .set({ willRenew: false, status: 'canceled', updatedAt: new Date() })
        .where(eq(subscriptions.userId, userId));
      return { applied: true, ignored: false, reason: 'canceled' as const };
    }
    if (type === 'EXPIRATION') {
      await tx
        .update(subscriptions)
        .set({ status: 'expired', willRenew: false, periodEnd: new Date(), updatedAt: new Date() })
        .where(eq(subscriptions.userId, userId));
      return { applied: true, ignored: false, reason: 'expired' as const };
    }
    if (type === 'REFUND') return refundPurchase(tx, userId, transactionId, userWallet);
    if (type !== 'INITIAL_PURCHASE' && type !== 'NON_RENEWING_PURCHASE' && type !== 'RENEWAL') {
      return { applied: false, ignored: true, reason: 'ignored_type' as const };
    }
    const [existing] = await tx.select().from(purchases).where(eq(purchases.storeTransactionId, transactionId));
    if (existing) return { applied: false, ignored: false, duplicate: true, reason: 'duplicate' as const };
    if (product.type === 'subscription') {
      const periodEnd = event.expiration_at_ms
        ? new Date(event.expiration_at_ms)
        : new Date(Date.now() + (product.periodDays ?? 7) * 24 * 60 * 60 * 1000);
      const [current] = await tx.select().from(subscriptions).where(eq(subscriptions.userId, userId));
      if (current) {
        await tx
          .update(subscriptions)
          .set({
            productId: product.id,
            status: 'active',
            periodEnd,
            willRenew: true,
            store: event.store || 'unknown',
            updatedAt: new Date(),
          })
          .where(eq(subscriptions.userId, userId));
      } else {
        await tx.insert(subscriptions).values({
          id: newId(),
          userId,
          productId: product.id,
          status: 'active',
          periodEnd,
          willRenew: true,
          store: event.store || 'unknown',
          updatedAt: new Date(),
        });
      }
      await tx.insert(purchases).values({
        id: newId(),
        userId,
        store: event.store || 'unknown',
        productId: product.id,
        storeTransactionId: transactionId,
        type: 'subscription',
        status: 'completed',
        amount: typeof event.price === 'number' ? event.price : null,
        currency: event.currency ?? null,
        raw,
      });
      return { applied: true, ignored: false, reason: 'subscription' as const };
    }
    if (product.type !== 'coin_pack') {
      return { applied: false, ignored: true, reason: 'points_not_sold' as const };
    }
    const [prior] = await tx
      .select({ id: purchases.id })
      .from(purchases)
      .where(and(eq(purchases.userId, userId), eq(purchases.type, 'coin_pack'), eq(purchases.status, 'completed')));
    const bonus = product.bonusCoins + (prior ? 0 : product.firstPurchaseBonus);
    const paid = product.coins;
    const now = new Date();
    if (paid > 0) {
      await tx.insert(ledgerEntries).values({
        id: newId(),
        userId,
        currency: 'coins_paid',
        amount: paid,
        reason: 'purchase',
        refType: 'purchase',
        refId: transactionId,
        idempotencyKey: `purchase:${transactionId}:paid`,
        createdAt: now,
      });
    }
    if (bonus > 0) {
      await tx.insert(ledgerEntries).values({
        id: newId(),
        userId,
        currency: 'coins_bonus',
        amount: bonus,
        reason: 'purchase',
        refType: 'purchase',
        refId: transactionId,
        idempotencyKey: `purchase:${transactionId}:bonus`,
        createdAt: now,
      });
    }
    await tx
      .update(wallets)
      .set({ paidCoins: userWallet.paidCoins + paid, bonusCoins: userWallet.bonusCoins + bonus })
      .where(eq(wallets.userId, userId));
    await tx.insert(purchases).values({
      id: newId(),
      userId,
      store: event.store || 'unknown',
      productId: product.id,
      storeTransactionId: transactionId,
      type: 'coin_pack',
      status: 'completed',
      amount: typeof event.price === 'number' ? event.price : null,
      currency: event.currency ?? null,
      raw,
    });
    return { applied: true, ignored: false, reason: 'coins' as const, paid, bonus };
  });
}

async function refundPurchase(
  tx: Tx,
  userId: string,
  transactionId: string,
  wallet: { paidCoins: number; bonusCoins: number },
) {
  const [purchase] = await tx.select().from(purchases).where(eq(purchases.storeTransactionId, transactionId));
  if (!purchase) return { applied: false, ignored: true, reason: 'unknown_purchase' as const };
  if (purchase.status === 'refunded') return { applied: false, ignored: false, duplicate: true, reason: 'duplicate' as const };
  if (purchase.type === 'subscription') {
    await tx
      .update(subscriptions)
      .set({ status: 'expired', willRenew: false, periodEnd: new Date(), updatedAt: new Date() })
      .where(eq(subscriptions.userId, userId));
    await tx.update(purchases).set({ status: 'refunded' }).where(eq(purchases.id, purchase.id));
    return { applied: true, ignored: false, reason: 'subscription_refund' as const };
  }
  const lines = await tx
    .select()
    .from(ledgerEntries)
    .where(and(eq(ledgerEntries.userId, userId), eq(ledgerEntries.refId, transactionId), eq(ledgerEntries.reason, 'purchase')));
  let paidCoins = wallet.paidCoins;
  let bonusCoins = wallet.bonusCoins;
  const now = new Date();
  for (const line of lines) {
    if (line.amount <= 0) continue;
    const reverseKey = `refund:${transactionId}:${line.currency}`;
    await tx.insert(ledgerEntries).values({
      id: newId(),
      userId,
      currency: line.currency,
      amount: -line.amount,
      reason: 'refund',
      refType: 'purchase',
      refId: transactionId,
      idempotencyKey: reverseKey,
      reversesEntryId: line.id,
      createdAt: now,
    });
    if (line.currency === 'coins_paid') paidCoins -= line.amount;
    if (line.currency === 'coins_bonus') bonusCoins -= line.amount;
  }
  await tx.update(wallets).set({ paidCoins, bonusCoins }).where(eq(wallets.userId, userId));
  await tx.update(purchases).set({ status: 'refunded' }).where(eq(purchases.id, purchase.id));
  return { applied: true, ignored: false, reason: 'refund' as const };
}

export async function accessToEpisode(userId: string, episodeId: string) {
  const { db } = await getDatabase();
  const [episode] = await db.select().from(episodes).where(eq(episodes.id, episodeId));
  if (!episode) throw new HttpError(404, 'not_found', 'Episode not found.');
  const [show] = await db.select().from(series).where(eq(series.id, episode.seriesId));
  if (!show || show.status !== 'live') throw new HttpError(404, 'not_found', 'Episode not found.');
  const price = episodeCoinPrice;
  if (episode.number <= show.freeEpisodeCount) {
    return { allowed: true as const, episode, show, price, source: 'free' as const };
  }
  const [subscription] = await db.select().from(subscriptions).where(eq(subscriptions.userId, userId));
  if (vipFrom(subscription, null).vipActive) {
    return { allowed: true as const, episode, show, price, source: 'vip' as const };
  }
  const [owned] = await db
    .select()
    .from(entitlements)
    .where(and(eq(entitlements.userId, userId), eq(entitlements.episodeId, episodeId)));
  if (owned) return { allowed: true as const, episode, show, price, source: owned.source };
  return { allowed: false as const, episode, show, price, source: 'locked' as const };
}
