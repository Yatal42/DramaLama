import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { useAvatar } from '@/context/Avatar';
import { useWallet } from '@/context/Wallet';
import { api } from '@/lib/api';
import { apiEnabled } from '@/lib/apiConfig';
import { isSkinSlot, skinById, unequipPatch, type SkinOffer, type SkinSlot } from '@/lib/skins';

const storageKey = 'dramalama.skins';
const clears = new Set<() => void>();

type InventoryState = {
  owned: string[];
  equipped: Partial<Record<SkinSlot, string>>;
};

type Result = { ok: true; message: string } | { ok: false; message: string };

type OwnedRow = { id: string; slot: string; equipped: boolean };

type InventoryValue = {
  owned: string[];
  equipped: Partial<Record<SkinSlot, string>>;
  owns: (id: string) => boolean;
  wearing: (id: string) => boolean;
  buy: (id: string) => Promise<Result>;
  equip: (id: string) => Promise<Result>;
  unequip: (id: string) => Promise<Result>;
};

const empty = (): InventoryState => ({ owned: [], equipped: {} });

function readState(raw: string | null): InventoryState {
  if (!raw) return empty();
  try {
    const parsed = JSON.parse(raw) as Partial<InventoryState>;
    const owned = Array.isArray(parsed.owned) ? parsed.owned.filter((id) => typeof id === 'string' && skinById(id)) : [];
    const equipped: Partial<Record<SkinSlot, string>> = {};
    if (parsed.equipped && typeof parsed.equipped === 'object') {
      for (const [slot, id] of Object.entries(parsed.equipped)) {
        if (isSkinSlot(slot) && typeof id === 'string' && owned.includes(id)) equipped[slot] = id;
      }
    }
    return { owned, equipped };
  } catch {
    return empty();
  }
}

function fromRows(rows: OwnedRow[]): InventoryState {
  const owned: string[] = [];
  const equipped: Partial<Record<SkinSlot, string>> = {};
  for (const row of rows) {
    const skin = skinById(row.id);
    if (!skin || !isSkinSlot(row.slot)) continue;
    owned.push(skin.id);
    if (row.equipped) equipped[skin.slot] = skin.id;
  }
  return { owned, equipped };
}

export function clearStoredSkins() {
  AsyncStorage.removeItem(storageKey).catch(() => {});
  clears.forEach((listener) => listener());
}

const InventoryContext = createContext<InventoryValue | null>(null);

export function InventoryProvider({ children }: { children: ReactNode }) {
  const wallet = useWallet();
  const avatar = useAvatar();
  const [state, setState] = useState<InventoryState>(empty);
  const stateRef = useRef(state);
  const pending = useRef(new Set<string>());
  const avatarUpdate = avatar.update;
  const applyPoints = wallet.applyPoints;

  const write = useCallback((next: InventoryState) => {
    stateRef.current = next;
    setState(next);
    AsyncStorage.setItem(storageKey, JSON.stringify(next)).catch(() => {});
  }, []);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    let cancelled = false;
    const listener = () => {
      const next = empty();
      stateRef.current = next;
      setState(next);
    };
    clears.add(listener);
    const load = async () => {
      const raw = await AsyncStorage.getItem(storageKey).catch(() => null);
      if (cancelled) return;
      if (!apiEnabled) {
        if (raw) {
          const next = readState(raw);
          stateRef.current = next;
          setState(next);
        }
        return;
      }
      const result = await api<{ points: number; owned: OwnedRow[] }>('/me/skins');
      if (cancelled) return;
      if (!result.ok) {
        if (raw) {
          const next = readState(raw);
          stateRef.current = next;
          setState(next);
        }
        return;
      }
      const next = fromRows(result.body.owned);
      write(next);
      applyPoints(result.body.points);
      const patch: SkinOffer['patch'] = {};
      for (const id of Object.values(next.equipped)) {
        const skin = id ? skinById(id) : undefined;
        if (skin) Object.assign(patch, skin.patch);
      }
      if (Object.keys(patch).length > 0) avatarUpdate(patch);
    };
    void load();
    return () => {
      cancelled = true;
      clears.delete(listener);
    };
  }, [applyPoints, avatarUpdate, wallet.customerId, write]);

  const miss = useCallback((id: string): SkinOffer | Result => {
    const skin = skinById(id);
    if (!skin) return { ok: false, message: 'That look is not in the shop.' };
    return skin;
  }, []);

  const buy = useCallback(
    async (id: string): Promise<Result> => {
      const skin = miss(id);
      if (!('id' in skin)) return skin;
      if (stateRef.current.owned.includes(skin.id)) return { ok: false, message: `You already own ${skin.name}.` };
      if (pending.current.has(skin.id)) return { ok: false, message: 'Purchase already in progress.' };
      pending.current.add(skin.id);
      try {
        if (apiEnabled) {
          const result = await api<{ charged: number; points: number; owned: OwnedRow[]; message?: string }>(
            `/me/skins/${skin.id}/buy`,
            { method: 'POST', body: '{}' },
          );
          if (!result.ok) {
            const priced = result.body as { message?: string; points?: number };
            const have = typeof priced.points === 'number' ? priced.points : wallet.points;
            return {
              ok: false,
              message: priced.message ?? `${skin.name} costs ${skin.price}. You have ${have}.`,
            };
          }
          write(fromRows(result.body.owned));
          applyPoints(
            result.body.points,
            result.body.charged > 0 ? { title: skin.name, amount: -result.body.charged } : undefined,
          );
          return {
            ok: true,
            message:
              result.body.charged > 0
                ? `${skin.name} is yours for ${result.body.charged} points. Equip it.`
                : `You already own ${skin.name}.`,
          };
        }
        if (wallet.points < skin.price) {
          return { ok: false, message: `${skin.name} costs ${skin.price}. You have ${wallet.points}.` };
        }
        if (!wallet.spendPoints(skin.price, skin.name)) {
          return { ok: false, message: `${skin.name} costs ${skin.price}. You have ${wallet.points}.` };
        }
        write({ owned: [...stateRef.current.owned, skin.id], equipped: stateRef.current.equipped });
        return { ok: true, message: `${skin.name} is yours for ${skin.price} points. Equip it.` };
      } finally {
        pending.current.delete(skin.id);
      }
    },
    [applyPoints, miss, wallet, write],
  );

  const equip = useCallback(
    async (id: string): Promise<Result> => {
      const skin = miss(id);
      if (!('id' in skin)) return skin;
      if (!stateRef.current.owned.includes(skin.id)) return { ok: false, message: 'Buy it first.' };
      if (apiEnabled) {
        const result = await api<{ points: number; owned: OwnedRow[]; message?: string }>(`/me/skins/${skin.id}/equip`, {
          method: 'POST',
          body: '{}',
        });
        if (!result.ok) return { ok: false, message: result.body.message ?? 'Buy it first.' };
        write(fromRows(result.body.owned));
      } else {
        write({
          owned: stateRef.current.owned,
          equipped: { ...stateRef.current.equipped, [skin.slot]: skin.id },
        });
      }
      avatarUpdate(skin.patch);
      return { ok: true, message: `${skin.name} is equipped.` };
    },
    [avatarUpdate, miss, write],
  );

  const unequip = useCallback(
    async (id: string): Promise<Result> => {
      const skin = miss(id);
      if (!('id' in skin)) return skin;
      if (stateRef.current.equipped[skin.slot] !== skin.id) return { ok: false, message: 'That look is not on.' };
      if (apiEnabled) {
        const result = await api<{ owned: OwnedRow[]; message?: string }>(`/me/skins/${skin.id}/unequip`, {
          method: 'POST',
          body: '{}',
        });
        if (!result.ok) return { ok: false, message: result.body.message ?? 'That look is not on.' };
        write(fromRows(result.body.owned));
      } else {
        const equipped = { ...stateRef.current.equipped };
        delete equipped[skin.slot];
        write({ owned: stateRef.current.owned, equipped });
      }
      avatarUpdate(unequipPatch(skin));
      return { ok: true, message: `${skin.name} is off. You still own it.` };
    },
    [avatarUpdate, miss, write],
  );

  const value = useMemo<InventoryValue>(
    () => ({
      owned: state.owned,
      equipped: state.equipped,
      owns: (id) => state.owned.includes(id),
      wearing: (id) => Object.values(state.equipped).includes(id),
      buy,
      equip,
      unequip,
    }),
    [buy, equip, state.equipped, state.owned, unequip],
  );

  return <InventoryContext.Provider value={value}>{children}</InventoryContext.Provider>;
}

export function useInventory() {
  const value = useContext(InventoryContext);
  if (!value) throw new Error('useInventory must be used within InventoryProvider');
  return value;
}
