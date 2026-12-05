import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '@/lib/api';
import { apiEnabled } from '@/lib/apiConfig';
import { ensureGuest } from '@/lib/session';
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

const progressKey = 'dramashorts.continue';
const savedKey = 'dramashorts.saved';
const likedKey = 'dramashorts.liked';

export type Progress = {
  seriesId: string;
  episodeId: string;
  positionSec: number;
  updatedAt: number;
};

type PlaybackContextValue = {
  ready: boolean;
  entries: Progress[];
  saved: string[];
  liked: string[];
  getProgress: (seriesId: string) => Progress | undefined;
  markProgress: (seriesId: string, episodeId: string, positionSec: number) => void;
  isSaved: (seriesId: string) => boolean;
  toggleSaved: (seriesId: string) => void;
  isLiked: (episodeId: string) => boolean;
  toggleLiked: (episodeId: string) => void;
  reset: () => void;
};

const PlaybackContext = createContext<PlaybackContextValue | null>(null);

function readList<T>(raw: string | null): T[] | undefined {
  if (!raw) return undefined;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : undefined;
  } catch {
    return undefined;
  }
}

function toggleIn(list: string[], value: string) {
  return list.includes(value) ? list.filter((item) => item !== value) : [value, ...list];
}

export function PlaybackProvider({ children }: { children: ReactNode }) {
  const [entries, setEntries] = useState<Progress[]>([]);
  const [saved, setSaved] = useState<string[]>([]);
  const [liked, setLiked] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const entriesRef = useRef(entries);
  const savedRef = useRef(saved);
  const likedRef = useRef(liked);
  const progressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.multiGet([progressKey, savedKey, likedKey])
      .then(([[, rawProgress], [, rawSaved], [, rawLiked]]) => {
        if (cancelled) return;
        const progress = readList<Progress>(rawProgress);
        const savedList = readList<string>(rawSaved);
        const likedList = readList<string>(rawLiked);
        if (progress) {
          entriesRef.current = progress;
          setEntries(progress);
        }
        if (savedList) {
          savedRef.current = savedList;
          setSaved(savedList);
        }
        if (likedList) {
          likedRef.current = likedList;
          setLiked(likedList);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!apiEnabled) return;
    let cancelled = false;
    ensureGuest()
      .then(async () => {
        const [progress, savedList, likedList] = await Promise.all([
          api<{ entries: Progress[] }>('/me/progress'),
          api<{ seriesIds: string[] }>('/me/saves'),
          api<{ episodeIds: string[] }>('/me/likes'),
        ]);
        if (cancelled) return;
        if (progress.ok) {
          entriesRef.current = progress.body.entries;
          setEntries(progress.body.entries);
          AsyncStorage.setItem(progressKey, JSON.stringify(progress.body.entries)).catch(() => {});
        }
        if (savedList.ok) {
          savedRef.current = savedList.body.seriesIds;
          setSaved(savedList.body.seriesIds);
          AsyncStorage.setItem(savedKey, JSON.stringify(savedList.body.seriesIds)).catch(() => {});
        }
        if (likedList.ok) {
          likedRef.current = likedList.body.episodeIds;
          setLiked(likedList.body.episodeIds);
          AsyncStorage.setItem(likedKey, JSON.stringify(likedList.body.episodeIds)).catch(() => {});
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const markProgress = useCallback(
    (seriesId: string, episodeId: string, positionSec: number) => {
      const next: Progress[] = [
        {
          seriesId,
          episodeId,
          positionSec: Math.max(0, positionSec),
          updatedAt: Date.now(),
        },
        ...entriesRef.current.filter((item) => item.seriesId !== seriesId),
      ];
      entriesRef.current = next;
      setEntries(next);
      AsyncStorage.setItem(progressKey, JSON.stringify(next)).catch(() => {});
      if (!apiEnabled) return;
      if (progressTimer.current) clearTimeout(progressTimer.current);
      progressTimer.current = setTimeout(() => {
        void api('/me/progress', {
          method: 'PUT',
          body: JSON.stringify({ seriesId, episodeId, positionSec: Math.max(0, positionSec) }),
        });
      }, 3000);
    },
    [],
  );

  const toggleSaved = useCallback((seriesId: string) => {
    const next = toggleIn(savedRef.current, seriesId);
    savedRef.current = next;
    setSaved(next);
    AsyncStorage.setItem(savedKey, JSON.stringify(next)).catch(() => {});
    if (apiEnabled) {
      void api(`/me/saves/${seriesId}`, {
        method: 'PUT',
        body: JSON.stringify({ saved: next.includes(seriesId) }),
      });
    }
  }, []);

  const toggleLiked = useCallback((episodeId: string) => {
    const next = toggleIn(likedRef.current, episodeId);
    likedRef.current = next;
    setLiked(next);
    AsyncStorage.setItem(likedKey, JSON.stringify(next)).catch(() => {});
    if (apiEnabled) {
      void api(`/me/likes/${episodeId}`, {
        method: 'PUT',
        body: JSON.stringify({ liked: next.includes(episodeId) }),
      });
    }
  }, []);

  const getProgress = useCallback(
    (seriesId: string) => entriesRef.current.find((item) => item.seriesId === seriesId),
    [],
  );

  const isSaved = useCallback((seriesId: string) => saved.includes(seriesId), [saved]);

  const isLiked = useCallback((episodeId: string) => liked.includes(episodeId), [liked]);

  const reset = useCallback(() => {
    entriesRef.current = [];
    savedRef.current = [];
    likedRef.current = [];
    setEntries([]);
    setSaved([]);
    setLiked([]);
    AsyncStorage.multiRemove([progressKey, savedKey, likedKey]).catch(() => {});
  }, []);

  const value = useMemo(
    () => ({
      ready,
      entries,
      saved,
      liked,
      getProgress,
      markProgress,
      isSaved,
      toggleSaved,
      isLiked,
      toggleLiked,
      reset,
    }),
    [ready, entries, saved, liked, getProgress, markProgress, isSaved, toggleSaved, isLiked, toggleLiked, reset],
  );

  return <PlaybackContext.Provider value={value}>{children}</PlaybackContext.Provider>;
}

export function usePlayback() {
  const value = useContext(PlaybackContext);
  if (!value) {
    throw new Error('usePlayback must be used within PlaybackProvider');
  }
  return value;
}
