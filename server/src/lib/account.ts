import { eq } from 'drizzle-orm';

import { getDatabase, type AppDatabase } from '../db/client';
import {
  accounts,
  adRewards,
  attributions,
  checkins,
  devices,
  entitlements,
  ledgerEntries,
  likes,
  ownedSkins,
  purchases,
  saves,
  sessions,
  subscriptions,
  users,
  wallets,
  watchProgress,
} from '../db/schema';

const guestDomain = '@guest.dramalama.invalid';

export async function moveGuestData(fromUserId: string, toUserId: string) {
  const { db } = await getDatabase();
  await db.transaction(async (tx) => {
    const [from] = await tx.select().from(users).where(eq(users.id, fromUserId));
    const [to] = await tx.select().from(users).where(eq(users.id, toUserId));
    if (!from || !to || from.id === to.id) return;
    await tx.update(users).set({ customerId: `moved-${from.id}` }).where(eq(users.id, from.id));
    await tx
      .update(users)
      .set({
        customerId: from.customerId,
        ageConfirmed: from.ageConfirmed,
        matureFilter: from.matureFilter,
        autoUnlock: from.autoUnlock,
        notificationsEnabled: from.notificationsEnabled,
        country: from.country,
        timeZone: from.timeZone,
        updatedAt: new Date(),
      })
      .where(eq(users.id, to.id));
    await tx.delete(wallets).where(eq(wallets.userId, to.id));
    await tx.update(wallets).set({ userId: to.id }).where(eq(wallets.userId, from.id));
    await tx.update(ledgerEntries).set({ userId: to.id }).where(eq(ledgerEntries.userId, from.id));
    await tx.delete(ownedSkins).where(eq(ownedSkins.userId, to.id));
    await tx.delete(checkins).where(eq(checkins.userId, to.id));
    await tx.update(ownedSkins).set({ userId: to.id }).where(eq(ownedSkins.userId, from.id));
    await tx.update(checkins).set({ userId: to.id }).where(eq(checkins.userId, from.id));
    await tx.update(entitlements).set({ userId: to.id }).where(eq(entitlements.userId, from.id));
    await tx.update(purchases).set({ userId: to.id }).where(eq(purchases.userId, from.id));
    await tx.update(subscriptions).set({ userId: to.id }).where(eq(subscriptions.userId, from.id));
    await tx.update(adRewards).set({ userId: to.id }).where(eq(adRewards.userId, from.id));
    await tx.update(watchProgress).set({ userId: to.id }).where(eq(watchProgress.userId, from.id));
    await tx.update(saves).set({ userId: to.id }).where(eq(saves.userId, from.id));
    await tx.update(likes).set({ userId: to.id }).where(eq(likes.userId, from.id));
    await tx.update(devices).set({ userId: to.id }).where(eq(devices.userId, from.id));
    await tx.update(attributions).set({ userId: to.id }).where(eq(attributions.userId, from.id));
  });
}

export async function providersFor(db: AppDatabase, userId: string) {
  const rows = await db.select().from(accounts).where(eq(accounts.userId, userId));
  const providers: Array<'apple' | 'google' | 'email'> = [];
  for (const row of rows) {
    if (row.providerId === 'apple') providers.push('apple');
    else if (row.providerId === 'google') providers.push('google');
    else if (row.providerId === 'credential') providers.push('email');
  }
  return providers;
}

export function publicEmail(email: string) {
  return email.endsWith(guestDomain) ? '' : email;
}

export async function closeAccount(userId: string) {
  const { db } = await getDatabase();
  const stamp = new Date();
  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({
        deletedAt: stamp,
        name: 'Deleted',
        email: `deleted+${userId}@deleted.dramalama.invalid`,
        image: null,
        country: null,
        timeZone: null,
        updatedAt: stamp,
      })
      .where(eq(users.id, userId));
    await tx.delete(sessions).where(eq(sessions.userId, userId));
    await tx.delete(devices).where(eq(devices.userId, userId));
    await tx.delete(watchProgress).where(eq(watchProgress.userId, userId));
    await tx.delete(saves).where(eq(saves.userId, userId));
    await tx.delete(likes).where(eq(likes.userId, userId));
  });
}
