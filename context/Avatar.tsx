import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { defaultLook, randomLook, sanitizeLook, type AvatarLook } from '@/lib/avatar';

const storageKey = 'dramalama.avatar.human';
const clears = new Set<() => void>();

export function clearStoredAvatar() {
  AsyncStorage.removeItem(storageKey).catch(() => {});
  clears.forEach((listener) => listener());
}

type AvatarContextValue = {
  look: AvatarLook;
  update: (patch: Partial<AvatarLook>) => void;
  randomize: () => void;
  reset: () => void;
};

const AvatarContext = createContext<AvatarContextValue | null>(null);

export function AvatarProvider({ children }: { children: ReactNode }) {
  const [look, setLook] = useState<AvatarLook>(defaultLook);

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(storageKey)
      .then((raw) => {
        if (cancelled || !raw) return;
        setLook(sanitizeLook(JSON.parse(raw)));
      })
      .catch(() => {});
    const listener = () => setLook(defaultLook);
    clears.add(listener);
    return () => {
      cancelled = true;
      clears.delete(listener);
    };
  }, []);

  const save = useCallback((next: AvatarLook) => {
    const look = sanitizeLook(next);
    setLook(look);
    AsyncStorage.setItem(storageKey, JSON.stringify(look)).catch(() => {});
  }, []);

  const update = useCallback((patch: Partial<AvatarLook>) => {
    setLook((current) => {
      const look = sanitizeLook({ ...current, ...patch });
      AsyncStorage.setItem(storageKey, JSON.stringify(look)).catch(() => {});
      return look;
    });
  }, []);

  const value = useMemo<AvatarContextValue>(
    () => ({
      look,
      update,
      randomize: () => save(randomLook()),
      reset: () => save(defaultLook),
    }),
    [look, save, update],
  );

  return <AvatarContext.Provider value={value}>{children}</AvatarContext.Provider>;
}

export function useAvatar() {
  const value = useContext(AvatarContext);
  if (!value) throw new Error('useAvatar must be used within AvatarProvider');
  return value;
}
