import { and, eq } from 'drizzle-orm';

import { getDatabase } from '../db/client';
import { checkins, episodes, ledgerEntries, ownedSkins, wallets } from '../db/schema';
import { HttpError } from './errors';
import { newId } from './ids';
import { shopSkin } from './skins';

export const checkInPoints = 10;
export const streakBonusPoints = 50;
export const episodeFinishPoints = 8;

const missionRewards: Record<string, number> = {
  checkin: 15,
  comment: 15,
  series: 20,
};

type Tx = Parameters<Parameters<Awaited<ReturnType<typeof getDatabase>>['db']['transaction']>[0]>[0];

export type OwnedSkin = { id: string; slot: string; equipped: boolean };

function shiftDate(iso: string, days: number) {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

export function resolvePlayDate(localDate?: string) {
  const today = new Date().toISOString().slice(0, 10);
  if (!localDate) return today;
  const allowed = [shiftDate(today, -1), today, shiftDate(today, 1)];
  if (!allowed.includes(localDate)) throw new HttpError(400, 'invalid_date', 'That day is out of range.');
  return localDate;
}

function isUnique(error: unknown) {
  if (!error || typeof error !== 'object') return false;
  const record = error as { code?: string; message?: string; cause?: { code?: string; message?: string } };
  const code = record.code ?? record.cause?.code;
  const message = `${record.message ?? ''} ${record.cause?.message ?? ''}`.toLowerCase();
  return code === '23505' || message.includes('duplicate');
}

async function walletPoints(userId: string) {
  const { db } = await getDatabase();
  const [wallet] = await db.select().from(wallets).where(eq(wallets.userId, userId));
  return wallet?.points ?? 0;
}

async function walletCoins(userId: string) {
  const { db } = await getDatabase();
  const [wallet] = await db.select().from(wallets).where(eq(wallets.userId, userId));
  return (wallet?.paidCoins ?? 0) + (wallet?.bonusCoins ?? 0);
}

async function grantBonusCoins(
  tx: Tx,
  wallet: { paidCoins: number; bonusCoins: number },
  input: { userId: string; amount: number; reason: string; idempotencyKey: string; refType: string; refId: string },
) {
  const balance = wallet.paidCoins + wallet.bonusCoins;
  const [existing] = await tx
    .select({ id: ledgerEntries.id })
    .from(ledgerEntries)
    .where(eq(ledgerEntries.idempotencyKey, input.idempotencyKey));
  if (existing || input.amount === 0) return { earned: 0, coins: balance };
  await tx.insert(ledgerEntries).values({
    id: newId(),
    userId: input.userId,
    currency: 'coins_bonus',
    amount: input.amount,
    reason: input.reason,
    refType: input.refType,
    refId: input.refId,
    idempotencyKey: input.idempotencyKey,
  });
  const bonusCoins = wallet.bonusCoins + input.amount;
  await tx.update(wallets).set({ bonusCoins }).where(eq(wallets.userId, input.userId));
  return { earned: input.amount, coins: wallet.paidCoins + bonusCoins };
}

function ownedFrom(rows: Array<{ skinId: string; slot: string; equipped: boolean }>): OwnedSkin[] {
  return rows.map((row) => ({ id: row.skinId, slot: row.slot, equipped: row.equipped }));
}

export async function rewardStatus(userId: string, localDate?: string) {
  const { db } = await getDatabase();
  const rows = await db.select().from(checkins).where(eq(checkins.userId, userId));
  const latest = [...rows].sort((a, b) => (a.localDate < b.localDate ? 1 : -1))[0];
  const status: { streak: number; lastCheckIn: string | null; claimedMissions?: string[] } = {
    streak: latest?.streak ?? 0,
    lastCheckIn: latest?.localDate ?? null,
  };
  if (!localDate || !/^\d{4}-\d{2}-\d{2}$/.test(localDate)) return status;
  const lines = await db
    .select({ key: ledgerEntries.idempotencyKey, refId: ledgerEntries.refId })
    .from(ledgerEntries)
    .where(and(eq(ledgerEntries.userId, userId), eq(ledgerEntries.reason, 'mission')));
  const suffix = `:${localDate}`;
  status.claimedMissions = lines
    .filter((line) => line.refId && line.key.endsWith(suffix))
    .map((line) => line.refId as string);
  return status;
}

export async function skinsView(userId: string) {
  const { db } = await getDatabase();
  const [wallet] = await db.select().from(wallets).where(eq(wallets.userId, userId));
  const rows = await db.select().from(ownedSkins).where(eq(ownedSkins.userId, userId));
  return { points: wallet?.points ?? 0, owned: ownedFrom(rows) };
}

async function grantPoints(
  tx: Tx,
  wallet: { points: number },
  input: { userId: string; amount: number; reason: string; idempotencyKey: string; refType: string; refId: string },
) {
  const [existing] = await tx
    .select({ id: ledgerEntries.id })
    .from(ledgerEntries)
    .where(eq(ledgerEntries.idempotencyKey, input.idempotencyKey));
  if (existing || input.amount === 0) return { earned: 0, points: wallet.points };
  await tx.insert(ledgerEntries).values({
    id: newId(),
    userId: input.userId,
    currency: 'points',
    amount: input.amount,
    reason: input.reason,
    refType: input.refType,
    refId: input.refId,
    idempotencyKey: input.idempotencyKey,
  });
  const points = wallet.points + input.amount;
  await tx.update(wallets).set({ points }).where(eq(wallets.userId, input.userId));
  return { earned: input.amount, points };
}

export async function checkIn(userId: string, localDate: string) {
  const { db } = await getDatabase();
  try {
    return await db.transaction(async (tx) => {
      const [wallet] = await tx.select().from(wallets).where(eq(wallets.userId, userId)).for('update');
      if (!wallet) throw new HttpError(409, 'wallet_missing', 'Wallet is missing.');
      const [existing] = await tx
        .select()
        .from(checkins)
        .where(and(eq(checkins.userId, userId), eq(checkins.localDate, localDate)));
      if (existing) {
        return {
          earned: 0,
          points: wallet.points,
          coins: wallet.paidCoins + wallet.bonusCoins,
          streak: existing.streak,
          date: localDate,
        };
      }
      const [yesterday] = await tx
        .select()
        .from(checkins)
        .where(and(eq(checkins.userId, userId), eq(checkins.localDate, shiftDate(localDate, -1))));
      const streak = yesterday ? yesterday.streak + 1 : 1;
      const earned = checkInPoints + (streak % 7 === 0 ? streakBonusPoints : 0);
      await tx.insert(checkins).values({ userId, localDate, streak, pointsGranted: earned });
      const granted = await grantPoints(tx, wallet, {
        userId,
        amount: earned,
        reason: 'checkin',
        idempotencyKey: `checkin:${userId}:${localDate}`,
        refType: 'checkin',
        refId: localDate,
      });
      const coins = await grantBonusCoins(tx, wallet, {
        userId,
        amount: granted.earned,
        reason: 'checkin',
        idempotencyKey: `checkin:${userId}:${localDate}:coins`,
        refType: 'checkin',
        refId: localDate,
      });
      return { earned: granted.earned, points: granted.points, coins: coins.coins, streak, date: localDate };
    });
  } catch (error) {
    if (!isUnique(error)) throw error;
    const [row] = await (await getDatabase()).db
      .select()
      .from(checkins)
      .where(and(eq(checkins.userId, userId), eq(checkins.localDate, localDate)));
    return {
      earned: 0,
      points: await walletPoints(userId),
      coins: await walletCoins(userId),
      streak: row?.streak ?? 1,
      date: localDate,
    };
  }
}

export async function claimMission(userId: string, missionId: string, localDate: string) {
  const reward = missionRewards[missionId];
  if (reward == null) throw new HttpError(404, 'not_found', 'That mission is not available.');
  const { db } = await getDatabase();
  try {
    return await db.transaction(async (tx) => {
      const [wallet] = await tx.select().from(wallets).where(eq(wallets.userId, userId)).for('update');
      if (!wallet) throw new HttpError(409, 'wallet_missing', 'Wallet is missing.');
      const granted = await grantPoints(tx, wallet, {
        userId,
        amount: reward,
        reason: 'mission',
        idempotencyKey: `mission:${userId}:${missionId}:${localDate}`,
        refType: 'mission',
        refId: missionId,
      });
      const coins = await grantBonusCoins(tx, wallet, {
        userId,
        amount: granted.earned,
        reason: 'mission',
        idempotencyKey: `mission:${userId}:${missionId}:${localDate}:coins`,
        refType: 'mission',
        refId: missionId,
      });
      return { ...granted, coins: coins.coins, date: localDate };
    });
  } catch (error) {
    if (!isUnique(error)) throw error;
    return { earned: 0, points: await walletPoints(userId), coins: await walletCoins(userId), date: localDate };
  }
}

export async function rewardEpisode(userId: string, episodeId: string) {
  const { db } = await getDatabase();
  const [episode] = await db.select({ id: episodes.id }).from(episodes).where(eq(episodes.id, episodeId));
  if (!episode) throw new HttpError(404, 'not_found', 'Episode not found.');
  try {
    return await db.transaction(async (tx) => {
      const [wallet] = await tx.select().from(wallets).where(eq(wallets.userId, userId)).for('update');
      if (!wallet) throw new HttpError(409, 'wallet_missing', 'Wallet is missing.');
      const granted = await grantPoints(tx, wallet, {
        userId,
        amount: episodeFinishPoints,
        reason: 'episode_finish',
        idempotencyKey: `finish:${userId}:${episodeId}`,
        refType: 'episode',
        refId: episodeId,
      });
      const coins = await grantBonusCoins(tx, wallet, {
        userId,
        amount: granted.earned,
        reason: 'episode_finish',
        idempotencyKey: `finish:${userId}:${episodeId}:coins`,
        refType: 'episode',
        refId: episodeId,
      });
      return { ...granted, coins: coins.coins };
    });
  } catch (error) {
    if (!isUnique(error)) throw error;
    return { earned: 0, points: await walletPoints(userId), coins: await walletCoins(userId) };
  }
}

export async function buySkin(userId: string, skinId: string) {
  const skin = shopSkin(skinId);
  if (!skin) throw new HttpError(404, 'not_found', 'That look is not in the shop.');
  const { db } = await getDatabase();
  try {
    return await db.transaction(async (tx) => {
      const [wallet] = await tx.select().from(wallets).where(eq(wallets.userId, userId)).for('update');
      if (!wallet) throw new HttpError(409, 'wallet_missing', 'Wallet is missing.');
      const [already] = await tx
        .select()
        .from(ownedSkins)
        .where(and(eq(ownedSkins.userId, userId), eq(ownedSkins.skinId, skinId)));
      if (already) {
        const rows = await tx.select().from(ownedSkins).where(eq(ownedSkins.userId, userId));
        return { charged: 0, points: wallet.points, owned: ownedFrom(rows) };
      }
      if (wallet.points < skin.price) {
        throw new HttpError(402, 'balance', `${skin.name} costs ${skin.price}. You have ${wallet.points}.`, {
          points: wallet.points,
          price: skin.price,
        });
      }
      const granted = await grantPoints(tx, wallet, {
        userId,
        amount: -skin.price,
        reason: 'skin',
        idempotencyKey: `skin:${userId}:${skinId}`,
        refType: 'skin',
        refId: skinId,
      });
      if (granted.earned === 0) {
        const rows = await tx.select().from(ownedSkins).where(eq(ownedSkins.userId, userId));
        return { charged: 0, points: granted.points, owned: ownedFrom(rows) };
      }
      await tx.insert(ownedSkins).values({ userId, skinId, slot: skin.slot, equipped: false });
      const rows = await tx.select().from(ownedSkins).where(eq(ownedSkins.userId, userId));
      return { charged: skin.price, points: granted.points, owned: ownedFrom(rows) };
    });
  } catch (error) {
    if (!isUnique(error)) throw error;
    const view = await skinsView(userId);
    return { charged: 0, points: view.points, owned: view.owned };
  }
}

export async function equipSkin(userId: string, skinId: string, equipped: boolean) {
  const skin = shopSkin(skinId);
  if (!skin) throw new HttpError(404, 'not_found', 'That look is not in the shop.');
  const { db } = await getDatabase();
  return db.transaction(async (tx) => {
    const [owned] = await tx
      .select()
      .from(ownedSkins)
      .where(and(eq(ownedSkins.userId, userId), eq(ownedSkins.skinId, skinId)));
    if (!owned) throw new HttpError(404, 'not_owned', 'Buy this look first.');
    if (equipped) {
      await tx
        .update(ownedSkins)
        .set({ equipped: false })
        .where(and(eq(ownedSkins.userId, userId), eq(ownedSkins.slot, skin.slot)));
    }
    await tx
      .update(ownedSkins)
      .set({ equipped })
      .where(and(eq(ownedSkins.userId, userId), eq(ownedSkins.skinId, skinId)));
    const [wallet] = await tx.select().from(wallets).where(eq(wallets.userId, userId));
    const rows = await tx.select().from(ownedSkins).where(eq(ownedSkins.userId, userId));
    return { points: wallet?.points ?? 0, owned: ownedFrom(rows) };
  });
}
