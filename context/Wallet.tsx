import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import type { Episode, Series } from '@/data/catalog';
import { firstPurchaseBonus, getProduct } from '@/data/store';
import { api } from '@/lib/api';
import { apiEnabled } from '@/lib/apiConfig';
import { dayKey, sameDay, yesterdayKey } from '@/lib/day';
import { celebrateCheckIn, celebrateMission } from '@/lib/loop';
import { isMissionClaimed, mergeClaimedToday } from '@/lib/missions';
import {
  bonusExpiryDays,
  checkInPayout,
  episodeCoinPrice,
  episodeFinishCoins,
  rewardedAdCoins,
  rewardedAdDailyCap,
  seriesCommentCoinCap,
  seriesCommentCoins,
  seriesCommentSeriesCap,
  welcomeCoins,
} from '@/lib/rewards';
import { ensureGuest, replaceToken } from '@/lib/session';

const walletKey = 'dramalama.wallet';
const ageGate = 16;
export { welcomeCoins };
export const commentPoints = 5;
export const likePoints = 2;
export const sharePoints = 5;
export const dailyCommentCap = 3;
export const dailyLikeCap = 5;
export const dailyShareCap = 3;
export const avatarColors = ['#FF2D6F', '#5B3FA8', '#2F6B5E', '#C46B4A', '#3E6B8A', '#B8862F'];

export type SignInProvider = 'apple' | 'google' | 'email';

export type Taste = {
  genres: string[];
  tropes: string[];
  disliked: string[];
  length: '' | 'short' | 'any' | 'long';
  times: string[];
  completed: boolean;
  rewarded: boolean;
};

export type Transaction = {
  id: string;
  title: string;
  amount: number;
  currency: 'coins' | 'points';
  at: number;
};

type WalletState = {
  customerId: string;
  displayName: string;
  email: string;
  avatarColor: string;
  providers: SignInProvider[];
  coins: number;
  paidCoins: number;
  bonusCoins: number;
  bonusExpiresAt?: number;
  adRewardDay?: string;
  adRewardsToday: number;
  points: number;
  streak: number;
  lastCheckIn?: string;
  commentDay?: string;
  commentsToday: number;
  likeDay?: string;
  likesToday: number;
  shareDay?: string;
  sharesToday: number;
  unlocked: string[];
  vipUntil?: number;
  vipPlan?: string;
  transactions: Transaction[];
  autoUnlock: boolean;
  notifications: boolean;
  matureFilter: boolean;
  personalization: boolean;
  captions: boolean;
  taste: Taste;
  finishedEpisodes: string[];
  claimedMissions: string[];
  purchases: string[];
  firstPurchaseDone: boolean;
  welcomed: boolean;
  rewardedSeries: string[];
  commentSeriesRewarded: number;
  ageConfirmed: boolean;
  ageBlocked: boolean;
  ageGate?: number;
  celebration?: string;
};

export type UnlockResult = { ok: true } | { ok: false; reason: 'balance' | 'unavailable'; message?: string };
export type ActionResult = { ok: true; message: string } | { ok: false; message: string };

type WalletContextValue = WalletState & {
  ready: boolean;
  isGuest: boolean;
  vipActive: boolean;
  vipRenews?: string;
  checkedInToday: boolean;
  adsRemaining: number;
  serverBacked: boolean;
  checkIn: () => Promise<{ earned: number; points: number }>;
  applyPoints: (points: number, entry?: { title: string; amount: number }) => void;
  canWatch: (show: Series, episode: Episode) => boolean;
  unlockWithCoins: (episodeId: string, price: number, title: string) => Promise<UnlockResult>;
  unlockWithAd: (episodeId: string, title: string) => Promise<UnlockResult>;
  purchase: (productId: string) => Promise<ActionResult>;
  restore: () => Promise<ActionResult>;
  rewardComment: () => number;
  rewardSeriesComment: (seriesId: string) => Promise<{ earned: number }>;
  rewardLike: () => number;
  rewardShare: () => number;
  noteFinished: (episodeId: string) => boolean;
  claimMission: (id: string, reward: number, title: string) => Promise<{ earned: number; points: number }>;
  saveTaste: (patch: Partial<Taste>) => void;
  completeQuiz: () => number;
  resetTaste: () => void;
  updateProfile: (patch: { displayName?: string; email?: string; avatarColor?: string }) => void;
  linkAccount: (
    provider: SignInProvider,
    profile?: { name?: string; email?: string; password?: string },
  ) => Promise<ActionResult>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  setPref: (
    patch: Partial<
      Pick<WalletState, 'autoUnlock' | 'notifications' | 'matureFilter' | 'personalization' | 'captions'>
    >,
  ) => void;
  dismissWelcome: () => void;
  confirmAge: () => void;
  blockAge: () => void;
  clearCelebration: () => void;
};

const WalletContext = createContext<WalletContextValue | null>(null);

function emptyTaste(): Taste {
  return {
    genres: [],
    tropes: [],
    disliked: [],
    length: '',
    times: [],
    completed: false,
    rewarded: false,
  };
}

function newCustomerId() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let id = 'DL-';
  for (let index = 0; index < 6; index += 1) {
    id += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return id;
}

function withTx(state: WalletState, title: string, amount: number, currency: Transaction['currency']): WalletState {
  if (amount === 0) return state;
  const entry: Transaction = {
    id: `${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    title,
    amount,
    currency,
    at: Date.now(),
  };
  return { ...state, transactions: [entry, ...state.transactions].slice(0, 60) };
}

function coinBalances(paidCoins: number, bonusCoins: number, bonusExpiresAt?: number) {
  return { paidCoins, bonusCoins, coins: paidCoins + bonusCoins, bonusExpiresAt };
}

function settleLocal(state: WalletState): WalletState {
  if (!state.bonusExpiresAt || state.bonusExpiresAt > Date.now() || state.bonusCoins <= 0) return state;
  const expired = state.bonusCoins;
  return withTx({ ...state, ...coinBalances(state.paidCoins, 0, undefined) }, 'Bonus expired', -expired, 'coins');
}

function giveBonus(state: WalletState, amount: number, title: string): WalletState {
  const current = settleLocal(state);
  const expires = Date.now() + bonusExpiryDays * 24 * 60 * 60 * 1000;
  return withTx(
    { ...current, ...coinBalances(current.paidCoins, current.bonusCoins + amount, expires) },
    title,
    amount,
    'coins',
  );
}

function applyServerCoins(
  state: WalletState,
  body: { coins?: number; paidCoins?: number; bonusCoins?: number; bonusExpiresAt?: string | null },
): WalletState {
  if (typeof body.paidCoins === 'number' && typeof body.bonusCoins === 'number') {
    return {
      ...state,
      ...coinBalances(body.paidCoins, body.bonusCoins, body.bonusExpiresAt ? Date.parse(body.bonusExpiresAt) : undefined),
    };
  }
  if (typeof body.coins === 'number') return { ...state, coins: body.coins };
  return state;
}

function initialState(): WalletState {
  const customerId = newCustomerId();
  return {
    customerId,
    displayName: 'Guest viewer',
    email: '',
    avatarColor: avatarColors[0],
    providers: [],
    paidCoins: 0,
    bonusCoins: apiEnabled ? 0 : welcomeCoins,
    coins: apiEnabled ? 0 : welcomeCoins,
    bonusExpiresAt: apiEnabled ? undefined : Date.now() + bonusExpiryDays * 24 * 60 * 60 * 1000,
    adRewardsToday: 0,
    points: 0,
    streak: 0,
    commentsToday: 0,
    likesToday: 0,
    sharesToday: 0,
    unlocked: [],
    transactions: apiEnabled
      ? []
      : [
          {
            id: `welcome-${customerId}`,
            title: 'Welcome coins',
            amount: welcomeCoins,
            currency: 'coins',
            at: Date.now(),
          },
        ],
    autoUnlock: false,
    notifications: true,
    matureFilter: false,
    personalization: true,
    captions: false,
    taste: emptyTaste(),
    finishedEpisodes: [],
    claimedMissions: [],
    purchases: [],
    firstPurchaseDone: false,
    welcomed: apiEnabled,
    rewardedSeries: [],
    commentSeriesRewarded: 0,
    ageConfirmed: false,
    ageBlocked: false,
    ageGate: undefined,
  };
}

function readState(raw: string | null): WalletState | undefined {
  if (!raw) return undefined;
  try {
    const parsed = JSON.parse(raw) as Partial<WalletState>;
    if (!parsed || typeof parsed.customerId !== 'string') return undefined;
    const base = initialState();
    return {
      ...base,
      ...parsed,
      customerId: parsed.customerId,
      ...(() => {
        const legacyCoins = typeof parsed.coins === 'number' ? parsed.coins : base.coins;
        const legacyPoints = typeof parsed.points === 'number' ? parsed.points : 0;
        const split = typeof parsed.paidCoins === 'number' && typeof parsed.bonusCoins === 'number';
        const paidCoins = split ? (parsed.paidCoins as number) : 0;
        const bonusCoins = split ? (parsed.bonusCoins as number) : legacyCoins + legacyPoints;
        return coinBalances(
          paidCoins,
          bonusCoins,
          typeof parsed.bonusExpiresAt === 'number' ? parsed.bonusExpiresAt : base.bonusExpiresAt,
        );
      })(),
      adRewardsToday: typeof parsed.adRewardsToday === 'number' ? parsed.adRewardsToday : 0,
      adRewardDay: typeof parsed.adRewardDay === 'string' ? parsed.adRewardDay : undefined,
      points: 0,
      streak: typeof parsed.streak === 'number' ? parsed.streak : 0,
      commentsToday: typeof parsed.commentsToday === 'number' ? parsed.commentsToday : 0,
      likesToday: typeof parsed.likesToday === 'number' ? parsed.likesToday : 0,
      sharesToday: typeof parsed.sharesToday === 'number' ? parsed.sharesToday : 0,
      unlocked: Array.isArray(parsed.unlocked) ? parsed.unlocked.filter((id) => typeof id === 'string') : [],
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : base.transactions,
      providers: Array.isArray(parsed.providers) ? parsed.providers : [],
      taste: { ...emptyTaste(), ...(parsed.taste ?? {}) },
      finishedEpisodes: Array.isArray(parsed.finishedEpisodes) ? parsed.finishedEpisodes : [],
      claimedMissions: Array.isArray(parsed.claimedMissions) ? parsed.claimedMissions : [],
      purchases: Array.isArray(parsed.purchases) ? parsed.purchases : [],
      welcomed: parsed.welcomed ?? true,
      rewardedSeries: Array.isArray(parsed.rewardedSeries)
        ? parsed.rewardedSeries.filter((id) => typeof id === 'string')
        : [],
      commentSeriesRewarded:
        typeof parsed.commentSeriesRewarded === 'number' ? parsed.commentSeriesRewarded : 0,
      ageConfirmed: parsed.ageGate === ageGate && parsed.ageConfirmed === true,
      ageBlocked: parsed.ageGate === ageGate ? false : (parsed.ageBlocked ?? false),
      ageGate: parsed.ageGate === ageGate ? ageGate : undefined,
      displayName: typeof parsed.displayName === 'string' ? parsed.displayName : 'Guest viewer',
      email: typeof parsed.email === 'string' ? parsed.email : '',
      avatarColor: typeof parsed.avatarColor === 'string' ? parsed.avatarColor : avatarColors[0],
      autoUnlock: parsed.autoUnlock ?? false,
      notifications: parsed.notifications ?? true,
      matureFilter: parsed.matureFilter ?? false,
      personalization: parsed.personalization ?? true,
      captions: parsed.captions ?? false,
      firstPurchaseDone: parsed.firstPurchaseDone ?? false,
      celebration: undefined,
    };
  } catch {
    return undefined;
  }
}

function countToday(day: string | undefined, count: number) {
  return sameDay(day) ? count : 0;
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<WalletState>(initialState);
  const [ready, setReady] = useState(false);
  const stateRef = useRef(state);
  const purchaseLock = useRef(0);
  const checkLock = useRef(false);
  const claimLock = useRef(new Set<string>());
  const serverReady = useRef(false);
  const welcomeDismissed = useRef(false);

  const commit = useCallback((next: WalletState) => {
    stateRef.current = next;
    setState(next);
    AsyncStorage.setItem(walletKey, JSON.stringify(next)).catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(walletKey)
      .then((raw) => {
        if (cancelled) return;
        const parsed = readState(raw);
        if (parsed && apiEnabled && serverReady.current) {
          const current = stateRef.current;
          const next = {
            ...current,
            points: parsed.points,
            streak: parsed.streak,
            lastCheckIn: parsed.lastCheckIn,
            commentsToday: parsed.commentsToday,
            likesToday: parsed.likesToday,
            sharesToday: parsed.sharesToday,
            taste: parsed.taste,
            finishedEpisodes: parsed.finishedEpisodes,
            claimedMissions: parsed.claimedMissions,
            avatarColor: parsed.avatarColor,
            personalization: parsed.personalization,
            captions: parsed.captions,
            ageConfirmed: parsed.ageGate === ageGate && parsed.ageConfirmed === true,
            ageBlocked: parsed.ageGate === ageGate ? false : parsed.ageBlocked,
            ageGate: parsed.ageGate === ageGate ? ageGate : undefined,
          };
          stateRef.current = next;
          setState(next);
        } else if (parsed) {
          const next = apiEnabled
            ? {
                ...parsed,
                coins: 0,
                unlocked: [],
                vipUntil: undefined,
                vipPlan: undefined,
                transactions: [],
                purchases: [],
                providers: [],
                welcomed: true,
              }
            : parsed;
          stateRef.current = next;
          setState(next);
        } else {
          commit(stateRef.current);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [commit]);

  const refreshServer = useCallback(async () => {
    const [me, wallet] = await Promise.all([
      api<{
        customerId: string;
        displayName: string;
        email: string;
        providers: SignInProvider[];
        ageConfirmed: boolean;
        matureFilter: boolean;
        autoUnlock: boolean;
        notificationsEnabled: boolean;
      }>('/me'),
      api<{
        coins: number;
        paidCoins?: number;
        bonusCoins?: number;
        bonusExpiresAt?: string | null;
        points: number;
        unlocked: string[];
        vipUntil: string | null;
        vipPlan: string | null;
        transactions: Transaction[];
        streak?: number;
        lastCheckIn?: string | null;
        claimedMissions?: string[];
        welcomePopupPending?: boolean;
        commentSeriesRewarded?: number;
        adsToday?: number;
      }>(`/me/wallet?localDate=${encodeURIComponent(dayKey())}`),
    ]);
    if (!me.ok || !wallet.ok) return;
    serverReady.current = true;
    const current = stateRef.current;
    commit({
      ...applyServerCoins(current, wallet.body),
      customerId: me.body.customerId,
      displayName: me.body.displayName,
      email: me.body.email,
      providers: me.body.providers,
      ageConfirmed: current.ageGate === ageGate && me.body.ageConfirmed,
      ageGate: current.ageGate,
      matureFilter: me.body.matureFilter,
      autoUnlock: me.body.autoUnlock,
      notifications: me.body.notificationsEnabled,
      points: 0,
      adRewardsToday: typeof wallet.body.adsToday === 'number' ? wallet.body.adsToday : current.adRewardsToday,
      adRewardDay: dayKey(),
      streak: typeof wallet.body.streak === 'number' ? wallet.body.streak : current.streak,
      lastCheckIn:
        wallet.body.lastCheckIn === undefined ? current.lastCheckIn : (wallet.body.lastCheckIn ?? undefined),
      claimedMissions: Array.isArray(wallet.body.claimedMissions)
        ? mergeClaimedToday(current.claimedMissions, wallet.body.claimedMissions)
        : current.claimedMissions,
      unlocked: wallet.body.unlocked,
      vipUntil: wallet.body.vipUntil ? Date.parse(wallet.body.vipUntil) : undefined,
      vipPlan: wallet.body.vipPlan ?? undefined,
      transactions: wallet.body.transactions,
      welcomed: welcomeDismissed.current || wallet.body.welcomePopupPending !== true,
      commentSeriesRewarded:
        typeof wallet.body.commentSeriesRewarded === 'number'
          ? wallet.body.commentSeriesRewarded
          : current.commentSeriesRewarded,
    });
  }, [commit]);

  useEffect(() => {
    if (!apiEnabled) return;
    let cancelled = false;
    ensureGuest()
      .then(() => {
        if (!cancelled) return refreshServer();
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [refreshServer]);

  const checkedInToday = sameDay(state.lastCheckIn);
  const vipActive = (state.vipUntil ?? 0) > Date.now();

  const canWatch = useCallback(
    (show: Series, episode: Episode) => {
      if ((state.vipUntil ?? 0) > Date.now()) return true;
      if (episode.number <= show.freeEpisodeCount) return true;
      return state.unlocked.includes(episode.id);
    },
    [state.unlocked, state.vipUntil],
  );

  const checkIn = useCallback(async () => {
    const current = stateRef.current;
    const now = dayKey();
    if (checkLock.current || sameDay(current.lastCheckIn)) return { earned: 0, points: 0 };
    checkLock.current = true;
    try {
      if (apiEnabled) {
        const result = await api<{
          earned: number;
          points: number;
          coins?: number;
          paidCoins?: number;
          bonusCoins?: number;
          bonusExpiresAt?: string | null;
          streak: number;
          date: string;
        }>('/me/checkin', {
          method: 'POST',
          body: JSON.stringify({ localDate: now }),
        });
        if (!result.ok) return { earned: 0, points: 0 };
        const latest = stateRef.current;
        const title = result.body.streak % 7 === 0 ? `Day ${result.body.streak} check-in` : 'Daily check-in';
        let next: WalletState = {
          ...applyServerCoins(latest, result.body),
          streak: result.body.streak,
          lastCheckIn: result.body.date,
        };
        if (result.body.earned > 0) {
          next = {
            ...withTx(next, title, result.body.earned, 'coins'),
            celebration: celebrateCheckIn(result.body.earned, result.body.streak),
          };
        }
        commit(next);
        return { earned: result.body.earned, points: 0 };
      }
      const streak = sameDay(current.lastCheckIn, yesterdayKey()) ? current.streak + 1 : 1;
      const earned = checkInPayout(streak);
      const title = streak % 7 === 0 ? `Day ${streak} check-in` : 'Daily check-in';
      const next = {
        ...giveBonus(current, earned, title),
        streak,
        lastCheckIn: now,
        celebration: celebrateCheckIn(earned, streak),
      };
      commit(next);
      return { earned, points: 0 };
    } finally {
      checkLock.current = false;
    }
  }, [commit]);

  const applyPoints = useCallback(
    (points: number, entry?: { title: string; amount: number }) => {
      const current = stateRef.current;
      let next: WalletState = { ...current, points };
      if (entry && entry.amount !== 0) next = withTx(next, entry.title, entry.amount, 'points');
      commit(next);
    },
    [commit],
  );

  const unlockWithCoins = useCallback(
    async (episodeId: string, _price: number, title: string): Promise<UnlockResult> => {
      if (apiEnabled) {
        const result = await api<{ coins?: number; charged?: number; message?: string }>(
          `/episodes/${episodeId}/unlock`,
          {
            method: 'POST',
            body: JSON.stringify({ method: 'coins', idempotencyKey: `${episodeId}-${Date.now()}` }),
          },
        );
        if (result.status === 402) return { ok: false, reason: 'balance' };
        if (!result.ok || typeof result.body.coins !== 'number') {
          return { ok: false, reason: 'unavailable', message: result.body.message ?? 'Unlock failed.' };
        }
        const current = stateRef.current;
        const charged = episodeCoinPrice;
        commit(
          withTx(
            {
              ...applyServerCoins(current, result.body),
              unlocked: current.unlocked.includes(episodeId) ? current.unlocked : [...current.unlocked, episodeId],
            },
            title,
            -charged,
            'coins',
          ),
        );
        return { ok: true };
      }
      const current = settleLocal(stateRef.current);
      if ((current.vipUntil ?? 0) > Date.now() || current.unlocked.includes(episodeId)) return { ok: true };
      if (current.coins < episodeCoinPrice) return { ok: false, reason: 'balance' };
      const paidSpend = Math.min(current.paidCoins, episodeCoinPrice);
      const bonusSpend = episodeCoinPrice - paidSpend;
      commit(
        withTx(
          {
            ...current,
            ...coinBalances(current.paidCoins - paidSpend, current.bonusCoins - bonusSpend, current.bonusExpiresAt),
            unlocked: [...current.unlocked, episodeId],
          },
          title,
          -episodeCoinPrice,
          'coins',
        ),
      );
      return { ok: true };
    },
    [commit],
  );

  const unlockWithAd = useCallback(
    async (episodeId: string, title: string): Promise<UnlockResult> => {
      const current = settleLocal(stateRef.current);
      const today = dayKey();
      const used = sameDay(current.adRewardDay) ? current.adRewardsToday : 0;
      if (used >= rewardedAdDailyCap) {
        return { ok: false, reason: 'unavailable', message: 'המכסה היומית של הפרסומות נגמרה.' };
      }
      const idempotencyKey = `ad-${today}-${used + 1}`;
      if (apiEnabled) {
        const result = await api<{
          earned?: number;
          capped?: boolean;
          message?: string;
          coins?: number;
          paidCoins?: number;
          bonusCoins?: number;
          bonusExpiresAt?: string | null;
          adsToday?: number;
        }>('/ads/reward-ticket', {
          method: 'POST',
          body: JSON.stringify({ episodeId, localDate: today, idempotencyKey }),
        });
        if (!result.ok) {
          return { ok: false, reason: 'unavailable', message: result.body.message ?? 'הפרסומת לא אושרה.' };
        }
        if (result.body.capped || (result.body.earned ?? 0) <= 0) {
          commit({
            ...applyServerCoins(stateRef.current, result.body),
            adRewardDay: today,
            adRewardsToday: result.body.adsToday ?? used,
          });
          return { ok: false, reason: 'unavailable', message: 'המכסה היומית של הפרסומות נגמרה.' };
        }
        commit({
          ...withTx(applyServerCoins(stateRef.current, result.body), title, result.body.earned ?? rewardedAdCoins, 'coins'),
          adRewardDay: today,
          adRewardsToday: result.body.adsToday ?? used + 1,
        });
        return { ok: true };
      }
      commit({
        ...giveBonus(current, rewardedAdCoins, title),
        adRewardDay: today,
        adRewardsToday: used + 1,
      });
      return { ok: true };
    },
    [commit],
  );

  const purchase = useCallback(
    async (productId: string): Promise<ActionResult> => {
      if (apiEnabled) {
        return {
          ok: false,
          message:
            'Coins and VIP are added only after the App Store or Google Play receipt reaches the server. This device cannot grant them.',
        };
      }
      const now = Date.now();
      if (now - purchaseLock.current < 700) return { ok: false, message: 'Purchase already in progress.' };
      purchaseLock.current = now;
      const product = getProduct(productId);
      if (!product) return { ok: false, message: 'That pack is not available.' };
      if (product.kind === 'points') {
        return { ok: false, message: 'The store sells coin packs and VIP.' };
      }
      const current = stateRef.current;
      let next: WalletState = { ...current, purchases: [productId, ...current.purchases] };
      if (product.kind === 'coins') {
        const settled = settleLocal(current);
        const pack = product.coins ?? 0;
        let bonus = product.bonusCoins ?? 0;
        let title = product.title;
        if (!settled.firstPurchaseDone) {
          bonus += firstPurchaseBonus;
          title = `${product.title} + ${firstPurchaseBonus} first-purchase bonus`;
        }
        const expires = bonus > 0 ? Date.now() + bonusExpiryDays * 24 * 60 * 60 * 1000 : settled.bonusExpiresAt;
        next = withTx(
          {
            ...settled,
            ...coinBalances(settled.paidCoins + pack, settled.bonusCoins + bonus, expires),
            purchases: [productId, ...settled.purchases],
            firstPurchaseDone: true,
          },
          title,
          pack + bonus,
          'coins',
        );
        commit(next);
        return { ok: true, message: `${pack + bonus} coins added.` };
      }
      const start = Math.max(current.vipUntil ?? 0, now);
      next.vipUntil = start + (product.vipDays ?? 7) * 24 * 60 * 60 * 1000;
      next.vipPlan = product.title;
      const vipEntry: Transaction = {
        id: `vip-${now}`,
        title: product.title,
        amount: 0,
        currency: 'coins',
        at: now,
      };
      next.transactions = [vipEntry, ...current.transactions].slice(0, 60);
      commit(next);
      return { ok: true, message: `${product.title} is active. Every episode is unlocked.` };
    },
    [commit],
  );

  const restore = useCallback(async (): Promise<ActionResult> => {
    if (apiEnabled) {
      const result = await api<{ message?: string; wallet?: { coins: number; vipUntil: string | null; vipPlan: string | null; unlocked: string[] } }>(
        '/store/restore',
        { method: 'POST', body: '{}' },
      );
      if (result.ok && result.body.wallet) {
        const current = stateRef.current;
        commit({
          ...applyServerCoins(current, result.body.wallet),
          unlocked: result.body.wallet.unlocked,
          vipUntil: result.body.wallet.vipUntil ? Date.parse(result.body.wallet.vipUntil) : undefined,
          vipPlan: result.body.wallet.vipPlan ?? undefined,
        });
      }
      return { ok: false, message: result.body.message ?? 'Nothing was restored.' };
    }
    const current = stateRef.current;
    if ((current.vipUntil ?? 0) > Date.now()) {
      return { ok: true, message: 'VIP is already active on this device.' };
    }
    const plan = current.purchases.map((id) => getProduct(id)).find((item) => item?.kind === 'vip');
    if (!plan) return { ok: false, message: 'No purchases to restore on this device.' };
    const now = Date.now();
    commit({
      ...current,
      vipUntil: now + (plan.vipDays ?? 7) * 24 * 60 * 60 * 1000,
      vipPlan: plan.title,
    });
    return { ok: true, message: `${plan.title} restored.` };
  }, [commit]);

  const grantPoints = useCallback(
    (
      dayName: 'commentDay' | 'likeDay' | 'shareDay',
      countName: 'commentsToday' | 'likesToday' | 'sharesToday',
      _cap: number,
      _points: number,
      _title: string,
    ) => {
      const current = stateRef.current;
      const now = dayKey();
      const count = sameDay(current[dayName]) ? current[countName] : 0;
      if (apiEnabled) {
        commit({
          ...current,
          [dayName]: now,
          [countName]: count + 1,
        });
        return 0;
      }
      let next: WalletState = {
        ...current,
        [dayName]: now,
        [countName]: count + 1,
      };
      commit(next);
      return 0;
    },
    [commit],
  );

  const rewardComment = useCallback(
    () => grantPoints('commentDay', 'commentsToday', dailyCommentCap, commentPoints, 'Comment'),
    [grantPoints],
  );

  const rewardSeriesComment = useCallback(
    async (seriesId: string) => {
      const current = stateRef.current;
      if (apiEnabled) {
        const result = await api<{
          earned?: number;
          coins?: number;
          commentSeriesRewarded?: number;
          message?: string;
        }>(`/me/series/${encodeURIComponent(seriesId)}/comment-reward`, {
          method: 'POST',
          body: '{}',
        });
        if (!result.ok) return { earned: 0 };
        const latest = stateRef.current;
        const earned = result.body.earned ?? 0;
        let next: WalletState = {
          ...latest,
          coins: typeof result.body.coins === 'number' ? result.body.coins : latest.coins,
          commentSeriesRewarded:
            typeof result.body.commentSeriesRewarded === 'number'
              ? result.body.commentSeriesRewarded
              : latest.commentSeriesRewarded,
        };
        if (earned > 0) {
          const rewardedSeries = latest.rewardedSeries.includes(seriesId)
            ? latest.rewardedSeries
            : [...latest.rewardedSeries, seriesId];
          next = withTx({ ...next, rewardedSeries }, 'Comment', earned, 'coins');
        }
        commit(next);
        return { earned };
      }
      if (current.rewardedSeries.includes(seriesId)) return { earned: 0 };
      if (
        current.rewardedSeries.length >= seriesCommentSeriesCap ||
        current.commentSeriesRewarded * seriesCommentCoins >= seriesCommentCoinCap
      ) {
        return { earned: 0 };
      }
      const rewardedSeries = [...current.rewardedSeries, seriesId];
      let next: WalletState = {
        ...current,
        rewardedSeries,
        commentSeriesRewarded: rewardedSeries.length,
        coins: current.coins + seriesCommentCoins,
      };
      next = withTx(next, 'Comment', seriesCommentCoins, 'coins');
      commit(next);
      return { earned: seriesCommentCoins };
    },
    [commit],
  );
  const rewardLike = useCallback(
    () => grantPoints('likeDay', 'likesToday', dailyLikeCap, likePoints, 'Like'),
    [grantPoints],
  );
  const rewardShare = useCallback(
    () => grantPoints('shareDay', 'sharesToday', dailyShareCap, sharePoints, 'Share'),
    [grantPoints],
  );

  const noteFinished = useCallback(
    (episodeId: string) => {
      const current = stateRef.current;
      if (current.finishedEpisodes.includes(episodeId)) return false;
      const firstEver = current.finishedEpisodes.length === 0;
      const finishedEpisodes = [...current.finishedEpisodes, episodeId];
      if (!apiEnabled) {
        commit({
          ...giveBonus(current, episodeFinishCoins, 'Episode finished'),
          finishedEpisodes,
        });
        return firstEver;
      }
      commit({ ...current, finishedEpisodes });
      void api<{
        earned: number;
        coins?: number;
        paidCoins?: number;
        bonusCoins?: number;
        bonusExpiresAt?: string | null;
      }>(`/me/episodes/${encodeURIComponent(episodeId)}/reward`, { method: 'POST', body: '{}' }).then((result) => {
        if (!result.ok || result.body.earned <= 0) return;
        const latest = stateRef.current;
        commit(withTx(applyServerCoins(latest, result.body), 'Episode finished', result.body.earned, 'coins'));
      });
      return firstEver;
    },
    [commit],
  );

  const claimMission = useCallback(
    async (id: string, reward: number, title: string) => {
      const current = stateRef.current;
      const key = `${id}:${dayKey()}`;
      if (isMissionClaimed(current.claimedMissions, id) || claimLock.current.has(key)) {
        return { earned: 0, points: current.points };
      }
      claimLock.current.add(key);
      try {
        if (apiEnabled) {
          const result = await api<{
            earned: number;
            points: number;
            coins?: number;
            paidCoins?: number;
            bonusCoins?: number;
            bonusExpiresAt?: string | null;
          }>('/me/missions/' + encodeURIComponent(id) + '/claim', {
            method: 'POST',
            body: JSON.stringify({ localDate: dayKey(), offsetMinutes: new Date().getTimezoneOffset() }),
          });
          const latest = stateRef.current;
          if (!result.ok) return { earned: 0, points: 0 };
          const claimedMissions = isMissionClaimed(latest.claimedMissions, id)
            ? latest.claimedMissions
            : [...latest.claimedMissions, key];
          if (result.body.earned <= 0) {
            commit({
              ...applyServerCoins(latest, result.body),
              claimedMissions,
            });
            return { earned: 0, points: 0 };
          }
          commit({
            ...withTx(applyServerCoins(latest, result.body), title, result.body.earned, 'coins'),
            claimedMissions,
            celebration: celebrateMission(title, result.body.earned),
          });
          return { earned: result.body.earned, points: 0 };
        }
        commit({
          ...giveBonus(current, reward, title),
          claimedMissions: [...current.claimedMissions, key],
          celebration: celebrateMission(title, reward),
        });
        return { earned: reward, points: 0 };
      } finally {
        claimLock.current.delete(key);
      }
    },
    [commit],
  );

  const saveTaste = useCallback(
    (patch: Partial<Taste>) => {
      const current = stateRef.current;
      commit({
        ...current,
        taste: {
          ...current.taste,
          ...patch,
          completed: current.taste.completed,
          rewarded: current.taste.rewarded,
        },
      });
    },
    [commit],
  );

  const completeQuiz = useCallback(() => {
    const current = stateRef.current;
    if (apiEnabled) {
      commit({ ...current, taste: { ...current.taste, completed: true } });
      return 0;
    }
    let next: WalletState = { ...current, taste: { ...current.taste, completed: true } };
    commit(next);
    return 0;
  }, [commit]);

  const resetTaste = useCallback(() => {
    const current = stateRef.current;
    commit({ ...current, taste: { ...emptyTaste(), rewarded: current.taste.rewarded } });
  }, [commit]);

  const updateProfile = useCallback(
    (patch: { displayName?: string; email?: string; avatarColor?: string }) => {
      const current = stateRef.current;
      const displayName = patch.displayName?.trim() || current.displayName;
      const email = patch.email !== undefined ? patch.email.trim() : current.email;
      commit({
        ...current,
        displayName,
        email,
        avatarColor: patch.avatarColor ?? current.avatarColor,
      });
      if (apiEnabled) {
        void api('/me', {
          method: 'PATCH',
          body: JSON.stringify({ displayName, email }),
        });
      }
    },
    [commit],
  );

  const linkAccount = useCallback(
    async (provider: SignInProvider, profile?: { name?: string; email?: string; password?: string }) => {
      if (apiEnabled) {
        const result = await api<{ token?: string | null; user?: { providers: SignInProvider[]; displayName: string; email: string }; message?: string }>(
          '/auth/link',
          {
            method: 'POST',
            body: JSON.stringify({
              provider,
              email: profile?.email,
              password: profile?.password,
              name: profile?.name,
            }),
          },
        );
        if (!result.ok || !result.body.user) {
          return { ok: false, message: result.body.message ?? 'That sign-in method is not connected yet.' };
        }
        if (result.body.token) await replaceToken(result.body.token);
        const current = stateRef.current;
        commit({
          ...current,
          providers: result.body.user.providers,
          displayName: result.body.user.displayName,
          email: result.body.user.email,
        });
        return { ok: true, message: 'Account linked.' };
      }
      const current = stateRef.current;
      const providers = current.providers.includes(provider) ? current.providers : [...current.providers, provider];
      const named = profile?.name?.trim();
      commit({
        ...current,
        providers,
        displayName: named || (current.displayName === 'Guest viewer' ? 'DramaLama viewer' : current.displayName),
        email: profile?.email?.trim() || current.email,
      });
      return { ok: true, message: 'Linked on this device.' };
    },
    [commit],
  );

  const signOut = useCallback(async () => {
    if (apiEnabled) {
      await api('/auth/sign-out', { method: 'POST' });
      await replaceToken(null);
      await ensureGuest(true);
      await refreshServer();
      return;
    }
    const current = stateRef.current;
    commit({
      ...current,
      providers: [],
      email: '',
      displayName: 'Guest viewer',
    });
  }, [commit, refreshServer]);

  const deleteAccount = useCallback(async () => {
    if (apiEnabled) {
      await api('/me', { method: 'DELETE' });
      await replaceToken(null);
      await ensureGuest(true);
      await refreshServer();
      return;
    }
    commit(initialState());
  }, [commit, refreshServer]);

  const setPref = useCallback(
    (
      patch: Partial<
        Pick<WalletState, 'autoUnlock' | 'notifications' | 'matureFilter' | 'personalization' | 'captions'>
      >,
    ) => {
      commit({ ...stateRef.current, ...patch });
      if (apiEnabled) {
        void api('/me', {
          method: 'PATCH',
          body: JSON.stringify({
            autoUnlock: patch.autoUnlock,
            notificationsEnabled: patch.notifications,
            matureFilter: patch.matureFilter,
          }),
        });
      }
    },
    [commit],
  );

  const dismissWelcome = useCallback(() => {
    welcomeDismissed.current = true;
    commit({ ...stateRef.current, welcomed: true });
    if (apiEnabled) {
      void api('/me/welcome/dismiss', { method: 'POST', body: '{}' });
    }
  }, [commit]);

  const confirmAge = useCallback(() => {
    commit({ ...stateRef.current, ageConfirmed: true, ageBlocked: false, ageGate });
    if (apiEnabled) void api('/me', { method: 'PATCH', body: JSON.stringify({ ageConfirmed: true }) });
  }, [commit]);

  const blockAge = useCallback(() => {
    commit({ ...stateRef.current, ageBlocked: true });
  }, [commit]);

  const clearCelebration = useCallback(() => {
    if (!stateRef.current.celebration) return;
    commit({ ...stateRef.current, celebration: undefined });
  }, [commit]);

  const value = useMemo<WalletContextValue>(
    () => ({
      ...state,
      commentsToday: countToday(state.commentDay, state.commentsToday),
      likesToday: countToday(state.likeDay, state.likesToday),
      sharesToday: countToday(state.shareDay, state.sharesToday),
      streak: checkedInToday || sameDay(state.lastCheckIn, yesterdayKey()) ? state.streak : 0,
      ready,
      serverBacked: apiEnabled,
      isGuest: state.providers.length === 0,
      vipActive,
      vipRenews: vipActive
        ? new Date(state.vipUntil ?? 0).toLocaleDateString('en', { month: 'short', day: 'numeric' })
        : undefined,
      checkedInToday,
      adsRemaining: Math.max(0, rewardedAdDailyCap - (sameDay(state.adRewardDay) ? state.adRewardsToday : 0)),
      checkIn,
      applyPoints,
      canWatch,
      unlockWithCoins,
      unlockWithAd,
      purchase,
      restore,
      rewardComment,
      rewardSeriesComment,
      rewardLike,
      rewardShare,
      noteFinished,
      claimMission,
      saveTaste,
      completeQuiz,
      resetTaste,
      updateProfile,
      linkAccount,
      signOut,
      deleteAccount,
      setPref,
      dismissWelcome,
      confirmAge,
      blockAge,
      clearCelebration,
    }),
    [
      state,
      ready,
      vipActive,
      checkedInToday,
      checkIn,
      applyPoints,
      canWatch,
      unlockWithCoins,
      unlockWithAd,
      purchase,
      restore,
      rewardComment,
      rewardSeriesComment,
      rewardLike,
      rewardShare,
      noteFinished,
      claimMission,
      saveTaste,
      completeQuiz,
      resetTaste,
      updateProfile,
      linkAccount,
      signOut,
      deleteAccount,
      setPref,
      dismissWelcome,
      confirmAge,
      blockAge,
      clearCelebration,
    ],
  );

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet() {
  const value = useContext(WalletContext);
  if (!value) throw new Error('useWallet must be used within WalletProvider');
  return value;
}
