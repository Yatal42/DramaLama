import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { useAvatar } from '@/context/Avatar';
import { useWallet } from '@/context/Wallet';
import { api } from '@/lib/api';
import { apiEnabled } from '@/lib/apiConfig';
import { isSkinSlot, skinById, type SkinOffer, type SkinSlot } from '@/lib/skins';

const storageKey = 'dramalama.skins';
const clears = new Set<() => void>();

type InventoryState = {
  owned: string[];
  equipped: Partial<Record<SkinSlot, string>>;
};

type OwnedRow = { id: string; slot: string; equipped: boolean };

type InventoryValue = {
  equipped: Partial<Record<SkinSlot, string>>;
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
  const avatarUpdate = avatar.update;
  const applyPoints = wallet.applyPoints;

  const write = useCallback((next: InventoryState) => {
    setState(next);
    AsyncStorage.setItem(storageKey, JSON.stringify(next)).catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    const listener = () => setState(empty());
    clears.add(listener);
    const load = async () => {
      const raw = await AsyncStorage.getItem(storageKey).catch(() => null);
      if (cancelled) return;
      if (!apiEnabled) {
        if (raw) setState(readState(raw));
        return;
      }
      const result = await api<{ points: number; owned: OwnedRow[] }>('/me/skins');
      if (cancelled) return;
      if (!result.ok) {
        if (raw) setState(readState(raw));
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

  const value = useMemo<InventoryValue>(() => ({ equipped: state.equipped }), [state.equipped]);

  return <InventoryContext.Provider value={value}>{children}</InventoryContext.Provider>;
}

export function useInventory() {
  const value = useContext(InventoryContext);
  if (!value) throw new Error('useInventory must be used within InventoryProvider');
  return value;
}
