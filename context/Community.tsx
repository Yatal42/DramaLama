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

const storageKey = 'dramalama.community';

export type UserComment = {
  id: string;
  episodeId: string;
  author: string;
  authorId: string;
  text: string;
  createdAt: number;
  parentId?: string;
};

type CommunityState = {
  comments: UserComment[];
  liked: string[];
  hidden: string[];
  blocked: string[];
};

type CommunityContextValue = CommunityState & {
  ready: boolean;
  count: (episodeId: string) => { added: number; hidden: number };
  addComment: (comment: UserComment) => void;
  toggleLike: (commentId: string) => boolean;
  report: (commentId: string) => void;
  block: (authorId: string) => void;
  reset: () => void;
};

const CommunityContext = createContext<CommunityContextValue | null>(null);

function empty(): CommunityState {
  return { comments: [], liked: [], hidden: [], blocked: [] };
}

function readState(raw: string | null): CommunityState | undefined {
  if (!raw) return undefined;
  try {
    const parsed = JSON.parse(raw) as Partial<CommunityState>;
    if (!parsed) return undefined;
    return {
      comments: Array.isArray(parsed.comments) ? parsed.comments : [],
      liked: Array.isArray(parsed.liked) ? parsed.liked : [],
      hidden: Array.isArray(parsed.hidden) ? parsed.hidden : [],
      blocked: Array.isArray(parsed.blocked) ? parsed.blocked : [],
    };
  } catch {
    return undefined;
  }
}

export function CommunityProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<CommunityState>(empty);
  const [ready, setReady] = useState(false);
  const stateRef = useRef(state);

  const commit = useCallback((next: CommunityState) => {
    stateRef.current = next;
    setState(next);
    AsyncStorage.setItem(storageKey, JSON.stringify(next)).catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(storageKey)
      .then((raw) => {
        if (cancelled) return;
        const parsed = readState(raw);
        if (parsed) {
          stateRef.current = parsed;
          setState(parsed);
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

  const count = useCallback(
    (episodeId: string) => ({
      added: state.comments.filter((item) => item.episodeId === episodeId).length,
      hidden: state.hidden.filter((id) => id.startsWith(`${episodeId}-`)).length,
    }),
    [state.comments, state.hidden],
  );

  const addComment = useCallback(
    (comment: UserComment) => {
      commit({ ...stateRef.current, comments: [comment, ...stateRef.current.comments] });
    },
    [commit],
  );

  const toggleLike = useCallback(
    (commentId: string) => {
      const current = stateRef.current;
      const liked = current.liked.includes(commentId)
        ? current.liked.filter((id) => id !== commentId)
        : [commentId, ...current.liked];
      commit({ ...current, liked });
      return liked.includes(commentId);
    },
    [commit],
  );

  const report = useCallback(
    (commentId: string) => {
      const current = stateRef.current;
      if (current.hidden.includes(commentId)) return;
      commit({ ...current, hidden: [...current.hidden, commentId] });
    },
    [commit],
  );

  const block = useCallback(
    (authorId: string) => {
      const current = stateRef.current;
      if (current.blocked.includes(authorId)) return;
      commit({ ...current, blocked: [...current.blocked, authorId] });
    },
    [commit],
  );

  const reset = useCallback(() => {
    commit(empty());
  }, [commit]);

  const value = useMemo(
    () => ({ ...state, ready, count, addComment, toggleLike, report, block, reset }),
    [state, ready, count, addComment, toggleLike, report, block, reset],
  );

  return <CommunityContext.Provider value={value}>{children}</CommunityContext.Provider>;
}

export function useCommunity() {
  const value = useContext(CommunityContext);
  if (!value) throw new Error('useCommunity must be used within CommunityProvider');
  return value;
}
