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
import { dayKey, yesterdayKey } from '@/lib/day';

const walletKey = 'dramalama.wallet';

export const welcomeCoins = 50;
export const checkInCoins = 10;
export const streakBonusCoins = 50;
export const commentPoints = 5;
export const likePoints = 2;
export const sharePoints = 5;
export const quizPoints = 40;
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
  ageConfirmed: boolean;
  ageBlocked: boolean;
  celebration?: string;
};

export type UnlockResult = { ok: true } | { ok: false; reason: 'balance' };
export type ActionResult = { ok: true; message: string } | { ok: false; message: string };

type WalletContextValue = WalletState & {
  ready: boolean;
  isGuest: boolean;
  vipActive: boolean;
  vipRenews?: string;
  checkedInToday: boolean;
  checkIn: () => number;
  canWatch: (show: Series, episode: Episode) => boolean;
  unlockWithCoins: (episodeId: string, price: number, title: string) => UnlockResult;
  unlockWithAd: (episodeId: string, title: string) => UnlockResult;
  purchase: (productId: string) => ActionResult;
  restore: () => ActionResult;
  rewardComment: () => number;
  rewardLike: () => number;
  rewardShare: () => number;
  noteFinished: (episodeId: string) => boolean;
  claimMission: (id: string, reward: number, title: string) => number;
  saveTaste: (patch: Partial<Taste>) => void;
  completeQuiz: () => number;
  resetTaste: () => void;
  updateProfile: (patch: { displayName?: string; email?: string; avatarColor?: string }) => void;
  linkAccount: (provider: SignInProvider, profile?: { name?: string; email?: string }) => void;
  signOut: () => void;
  deleteAccount: () => void;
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

function initialState(): WalletState {
  const customerId = newCustomerId();
  return {
    customerId,
    displayName: 'Guest viewer',
    email: '',
    avatarColor: avatarColors[0],
    providers: [],
    coins: welcomeCoins,
    points: 0,
    streak: 0,
    commentsToday: 0,
    likesToday: 0,
    sharesToday: 0,
    unlocked: [],
    transactions: [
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
    welcomed: false,
    ageConfirmed: false,
    ageBlocked: false,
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
      coins: typeof parsed.coins === 'number' ? parsed.coins : base.coins,
      points: typeof parsed.points === 'number' ? parsed.points : 0,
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
      ageConfirmed: parsed.ageConfirmed ?? true,
      ageBlocked: parsed.ageBlocked ?? false,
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
  return day === dayKey() ? count : 0;
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<WalletState>(initialState);
  const [ready, setReady] = useState(false);
  const stateRef = useRef(state);
  const purchaseLock = useRef(0);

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
        if (parsed) {
          stateRef.current = parsed;
          setState(parsed);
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

  const today = dayKey();
  const checkedInToday = state.lastCheckIn === today;
  const vipActive = (state.vipUntil ?? 0) > Date.now();

  const canWatch = useCallback(
    (show: Series, episode: Episode) => {
      if ((state.vipUntil ?? 0) > Date.now()) return true;
      if (episode.number <= show.freeEpisodeCount) return true;
      return state.unlocked.includes(episode.id);
    },
    [state.unlocked, state.vipUntil],
  );

  const checkIn = useCallback(() => {
    const current = stateRef.current;
    const now = dayKey();
    if (current.lastCheckIn === now) return 0;
    const streak = current.lastCheckIn === yesterdayKey() ? current.streak + 1 : 1;
    const earned = checkInCoins + (streak % 7 === 0 ? streakBonusCoins : 0);
    commit(
      withTx(
        { ...current, streak, lastCheckIn: now, coins: current.coins + earned },
        streak % 7 === 0 ? `Day ${streak} check-in` : 'Daily check-in',
        earned,
        'coins',
      ),
    );
    return earned;
  }, [commit]);

  const unlockWithCoins = useCallback(
    (episodeId: string, price: number, title: string): UnlockResult => {
      const current = stateRef.current;
      if ((current.vipUntil ?? 0) > Date.now() || current.unlocked.includes(episodeId)) return { ok: true };
      if (current.coins < price) return { ok: false, reason: 'balance' };
      commit(
        withTx(
          { ...current, coins: current.coins - price, unlocked: [...current.unlocked, episodeId] },
          title,
          -price,
          'coins',
        ),
      );
      return { ok: true };
    },
    [commit],
  );

  const unlockWithAd = useCallback(
    (episodeId: string, title: string): UnlockResult => {
      const current = stateRef.current;
      if ((current.vipUntil ?? 0) > Date.now() || current.unlocked.includes(episodeId)) return { ok: true };
      commit({
        ...current,
        unlocked: [...current.unlocked, episodeId],
        transactions: [
          {
            id: `ad-${episodeId}-${Date.now()}`,
            title,
            amount: 0,
            currency: 'coins',
            at: Date.now(),
          } satisfies Transaction,
          ...current.transactions,
        ].slice(0, 60),
      });
      return { ok: true };
    },
    [commit],
  );

  const purchase = useCallback(
    (productId: string): ActionResult => {
      const now = Date.now();
      if (now - purchaseLock.current < 700) return { ok: false, message: 'Purchase already in progress.' };
      purchaseLock.current = now;
      const product = getProduct(productId);
      if (!product) return { ok: false, message: 'That pack is not available.' };
      const current = stateRef.current;
      let next: WalletState = { ...current, purchases: [productId, ...current.purchases] };
      if (product.kind === 'coins') {
        let amount = (product.coins ?? 0) + (product.bonusCoins ?? 0);
        let title = product.title;
        if (!current.firstPurchaseDone) {
          amount += firstPurchaseBonus;
          next.firstPurchaseDone = true;
          title = `${product.title} + ${firstPurchaseBonus} first-purchase bonus`;
        }
        next.coins += amount;
        next = withTx(next, title, amount, 'coins');
        commit(next);
        return { ok: true, message: `${amount} coins added.` };
      }
      if (product.kind === 'points') {
        const amount = (product.points ?? 0) + (product.bonusPoints ?? 0);
        next.points += amount;
        next = withTx(next, product.title, amount, 'points');
        commit(next);
        return { ok: true, message: `${amount} points added. The live app waits for the store receipt first.` };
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

  const restore = useCallback((): ActionResult => {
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
      cap: number,
      points: number,
      title: string,
    ) => {
      const current = stateRef.current;
      const now = dayKey();
      const count = current[dayName] === now ? current[countName] : 0;
      const earned = count < cap ? points : 0;
      let next: WalletState = {
        ...current,
        [dayName]: now,
        [countName]: count + 1,
        points: current.points + earned,
      };
      if (earned > 0) next = withTx(next, title, earned, 'points');
      commit(next);
      return earned;
    },
    [commit],
  );

  const rewardComment = useCallback(
    () => grantPoints('commentDay', 'commentsToday', dailyCommentCap, commentPoints, 'Comment'),
    [grantPoints],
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
      const finishedEpisodes = [...current.finishedEpisodes, episodeId];
      commit({ ...current, finishedEpisodes });
      return finishedEpisodes.length === 1;
    },
    [commit],
  );

  const claimMission = useCallback(
    (id: string, reward: number, title: string) => {
      const current = stateRef.current;
      const key = `${id}:${dayKey()}`;
      if (current.claimedMissions.includes(key)) return 0;
      commit(
        withTx(
          {
            ...current,
            points: current.points + reward,
            claimedMissions: [...current.claimedMissions, key],
            celebration: `${title} · +${reward} points`,
          },
          title,
          reward,
          'points',
        ),
      );
      return reward;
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
    let next: WalletState = { ...current, taste: { ...current.taste, completed: true } };
    let earned = 0;
    if (!current.taste.rewarded) {
      earned = quizPoints;
      next = withTx(
        {
          ...next,
          points: current.points + earned,
          taste: { ...next.taste, rewarded: true },
          celebration: `+${earned} points for sharing your taste`,
        },
        'Taste quiz',
        earned,
        'points',
      );
    }
    commit(next);
    return earned;
  }, [commit]);

  const resetTaste = useCallback(() => {
    const current = stateRef.current;
    commit({ ...current, taste: { ...emptyTaste(), rewarded: current.taste.rewarded } });
  }, [commit]);

  const updateProfile = useCallback(
    (patch: { displayName?: string; email?: string; avatarColor?: string }) => {
      const current = stateRef.current;
      commit({
        ...current,
        displayName: patch.displayName?.trim() || current.displayName,
        email: patch.email !== undefined ? patch.email.trim() : current.email,
        avatarColor: patch.avatarColor ?? current.avatarColor,
      });
    },
    [commit],
  );

  const linkAccount = useCallback(
    (provider: SignInProvider, profile?: { name?: string; email?: string }) => {
      const current = stateRef.current;
      const providers = current.providers.includes(provider) ? current.providers : [...current.providers, provider];
      const named = profile?.name?.trim();
      commit({
        ...current,
        providers,
        displayName: named || (current.displayName === 'Guest viewer' ? 'DramaLama viewer' : current.displayName),
        email: profile?.email?.trim() || current.email,
      });
    },
    [commit],
  );

  const signOut = useCallback(() => {
    const current = stateRef.current;
    commit({
      ...current,
      providers: [],
      email: '',
      displayName: 'Guest viewer',
    });
  }, [commit]);

  const deleteAccount = useCallback(() => {
    commit(initialState());
  }, [commit]);

  const setPref = useCallback(
    (
      patch: Partial<
        Pick<WalletState, 'autoUnlock' | 'notifications' | 'matureFilter' | 'personalization' | 'captions'>
      >,
    ) => {
      commit({ ...stateRef.current, ...patch });
    },
    [commit],
  );

  const dismissWelcome = useCallback(() => {
    commit({ ...stateRef.current, welcomed: true });
  }, [commit]);

  const confirmAge = useCallback(() => {
    commit({ ...stateRef.current, ageConfirmed: true, ageBlocked: false });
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
      streak: checkedInToday || state.lastCheckIn === yesterdayKey() ? state.streak : 0,
      ready,
      isGuest: state.providers.length === 0,
      vipActive,
      vipRenews: vipActive
        ? new Date(state.vipUntil ?? 0).toLocaleDateString('en', { month: 'short', day: 'numeric' })
        : undefined,
      checkedInToday,
      checkIn,
      canWatch,
      unlockWithCoins,
      unlockWithAd,
      purchase,
      restore,
      rewardComment,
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
      canWatch,
      unlockWithCoins,
      unlockWithAd,
      purchase,
      restore,
      rewardComment,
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
