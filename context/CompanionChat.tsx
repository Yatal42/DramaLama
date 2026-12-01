import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { useAvatar } from '@/context/Avatar';
import { useInventory } from '@/context/Inventory';
import { usePlayback } from '@/context/Playback';
import { useWallet } from '@/context/Wallet';
import {
  cleanCompanionName,
  companionGreeting,
  companionMessage,
  createCompanionProvider,
  defaultCompanionName,
  lookSummary,
  namedViewer,
  type CompanionMessage,
  type CompanionProvider,
} from '@/lib/companion';
import { equippedNames } from '@/lib/skins';

const storageKey = 'dramalama.companion';
const maxMessages = 80;
const clears = new Set<() => void>();

type Stored = { name: string; messages: CompanionMessage[] };

type CompanionChatValue = {
  name: string;
  messages: CompanionMessage[];
  hydrated: boolean;
  typing: boolean;
  rename: (value: string) => void;
  send: (text: string) => Promise<void>;
};

const CompanionChatContext = createContext<CompanionChatValue | null>(null);

function readMessage(value: unknown): CompanionMessage | null {
  if (!value || typeof value !== 'object') return null;
  const raw = value as Partial<CompanionMessage>;
  if (raw.role !== 'companion' && raw.role !== 'viewer') return null;
  if (typeof raw.text !== 'string' || !raw.text.trim()) return null;
  const seriesIds = Array.isArray(raw.seriesIds)
    ? raw.seriesIds.filter((id): id is string => typeof id === 'string').slice(0, 3)
    : undefined;
  return {
    id: typeof raw.id === 'string' ? raw.id : `${Date.now()}`,
    role: raw.role,
    text: raw.text,
    seriesIds: seriesIds && seriesIds.length > 0 ? seriesIds : undefined,
    at: typeof raw.at === 'number' ? raw.at : Date.now(),
  };
}

function readStored(raw: string | null): Stored {
  if (!raw) return { name: defaultCompanionName, messages: [] };
  try {
    const parsed = JSON.parse(raw) as Partial<Stored>;
    const name = cleanCompanionName(typeof parsed.name === 'string' ? parsed.name : defaultCompanionName);
    const messages = Array.isArray(parsed.messages)
      ? parsed.messages.map(readMessage).filter((item): item is CompanionMessage => Boolean(item)).slice(-maxMessages)
      : [];
    return { name, messages };
  } catch {
    return { name: defaultCompanionName, messages: [] };
  }
}

export function clearStoredCompanion() {
  AsyncStorage.removeItem(storageKey).catch(() => {});
  clears.forEach((listener) => listener());
}

export function CompanionChatProvider({ children }: { children: ReactNode }) {
  const wallet = useWallet();
  const { look } = useAvatar();
  const inventory = useInventory();
  const { entries } = usePlayback();
  const provider = useMemo<CompanionProvider>(() => createCompanionProvider(), []);
  const [name, setName] = useState(defaultCompanionName);
  const [messages, setMessages] = useState<CompanionMessage[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [typing, setTyping] = useState(false);
  const nameRef = useRef(name);
  const messagesRef = useRef(messages);
  const sending = useRef(false);
  const lookRef = useRef(look);
  const equippedRef = useRef(inventory.equipped);
  const walletRef = useRef(wallet);
  const watchedRef = useRef(entries.map((entry) => entry.seriesId));

  useEffect(() => {
    lookRef.current = look;
  }, [look]);

  useEffect(() => {
    equippedRef.current = inventory.equipped;
  }, [inventory.equipped]);

  useEffect(() => {
    walletRef.current = wallet;
  }, [wallet]);

  useEffect(() => {
    watchedRef.current = entries.map((entry) => entry.seriesId);
  }, [entries]);

  const persist = useCallback((nextName: string, nextMessages: CompanionMessage[]) => {
    const stored: Stored = { name: nextName, messages: nextMessages.slice(-maxMessages) };
    AsyncStorage.setItem(storageKey, JSON.stringify(stored)).catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    const reset = () => {
      nameRef.current = defaultCompanionName;
      messagesRef.current = [];
      setName(defaultCompanionName);
      setMessages([]);
    };
    clears.add(reset);
    AsyncStorage.getItem(storageKey)
      .then((raw) => {
        if (cancelled) return;
        const stored = readStored(raw);
        nameRef.current = stored.name;
        messagesRef.current = stored.messages;
        setName(stored.name);
        setMessages(stored.messages);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setHydrated(true);
      });
    return () => {
      cancelled = true;
      clears.delete(reset);
    };
  }, []);

  const rename = useCallback(
    (value: string) => {
      const next = cleanCompanionName(value);
      nameRef.current = next;
      setName(next);
      persist(next, messagesRef.current);
    },
    [persist],
  );

  const send = useCallback(
    async (text: string) => {
      const value = text.trim();
      if (!value || !hydrated || sending.current) return;
      sending.current = true;
      const viewerName = walletRef.current.displayName;
      const prior =
        messagesRef.current.length > 0
          ? messagesRef.current
          : [companionGreeting(nameRef.current, viewerName)];
      const history = [...prior, companionMessage('viewer', value)].slice(-maxMessages);
      messagesRef.current = history;
      setMessages(history);
      persist(nameRef.current, history);
      setTyping(true);
      try {
        const current = walletRef.current;
        const turn = await provider.reply({
          history,
          userText: value,
          memory: {
            companionName: nameRef.current,
            viewerName: namedViewer(current.displayName),
            lookSummary: lookSummary(lookRef.current),
            equippedSkins: equippedNames(equippedRef.current),
          },
          facts: {
            customerId: current.customerId,
            coins: current.coins,
            points: current.points,
            vip: current.vipActive,
            watchedIds: watchedRef.current,
          },
        });
        const replyText = turn.text.trim() || "I'm here. Say that again?";
        const next = [...messagesRef.current, companionMessage('companion', replyText, turn.seriesIds)].slice(-maxMessages);
        messagesRef.current = next;
        setMessages(next);
        persist(nameRef.current, next);
      } catch {
        const next = [
          ...messagesRef.current,
          companionMessage('companion', 'I missed that. Say it once more?'),
        ].slice(-maxMessages);
        messagesRef.current = next;
        setMessages(next);
        persist(nameRef.current, next);
      } finally {
        sending.current = false;
        setTyping(false);
      }
    },
    [hydrated, persist, provider],
  );

  const value = useMemo<CompanionChatValue>(
    () => ({ name, messages, hydrated, typing, rename, send }),
    [hydrated, messages, name, rename, send, typing],
  );

  return <CompanionChatContext.Provider value={value}>{children}</CompanionChatContext.Provider>;
}

export function useCompanionChat() {
  const value = useContext(CompanionChatContext);
  if (!value) throw new Error('useCompanionChat must be used within CompanionChatProvider');
  return value;
}
