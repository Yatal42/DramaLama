import { getLiveSeries, type Series } from '@/data/catalog';
import { apiBase, apiEnabled } from '@/lib/apiConfig';
import { genderLabels, hairLabels, outfitLabels, type AvatarLook } from '@/lib/avatar';
import { fallbackCompanionProvider } from '@/lib/companionFallback';
import { createHttpCompanionProvider } from '@/lib/companionHttp';
import { ensureGuest } from '@/lib/session';

export const defaultCompanionName = 'Lama';

export const companionQuickReplies = [
  'How are you?',
  'I need to vent',
  'Can I ask your advice?',
  'What should I watch?',
];

export type CompanionRole = 'companion' | 'viewer';

export type CompanionMessage = {
  id: string;
  role: CompanionRole;
  text: string;
  seriesIds?: string[];
  at: number;
};

export type CompanionMemory = {
  companionName: string;
  viewerName: string;
  lookSummary: string;
  equippedSkins: string[];
};

export type CompanionFacts = {
  customerId: string;
  coins: number;
  points: number;
  vip: boolean;
  watchedIds: string[];
};

export type CompanionRequest = {
  history: CompanionMessage[];
  memory: CompanionMemory;
  facts: CompanionFacts;
  userText: string;
};

export type CompanionTurn = {
  text: string;
  seriesIds?: string[];
};

export type CompanionProvider = {
  reply: (input: CompanionRequest) => Promise<CompanionTurn>;
};

let counter = 0;

export function companionMessage(role: CompanionRole, text: string, seriesIds?: string[]): CompanionMessage {
  counter += 1;
  const ids = seriesIds?.filter((id) => id.length > 0).slice(0, 3);
  return {
    id: `${Date.now()}-${counter}`,
    role,
    text,
    seriesIds: ids && ids.length > 0 ? ids : undefined,
    at: Date.now(),
  };
}

export function cleanCompanionName(value: string) {
  const next = value.replace(/\s+/g, ' ').trim().slice(0, 18);
  return next || defaultCompanionName;
}

export function namedViewer(name: string) {
  if (!name || name === 'Guest viewer' || name === 'DramaLama viewer') return '';
  return name;
}

export function companionGreeting(companionName: string, viewerName: string): CompanionMessage {
  const who = namedViewer(viewerName);
  const hello = who ? `Hey ${who}.` : 'Hey.';
  return companionMessage(
    'companion',
    `${hello} I'm ${companionName}. Talk to me — I'm your friend, not a menu. Vent, ask, or just say what's going on.`,
  );
}

export function lookSummary(look: AvatarLook) {
  const hair = look.hair === 'none' ? 'bald' : `${hairLabels[look.hair].toLowerCase()} hair`;
  return `${genderLabels[look.gender].toLowerCase()}, ${hair}, ${outfitLabels[look.outfit].toLowerCase()}`;
}

export function seriesByIds(ids: string[] | undefined): Series[] {
  if (!ids?.length) return [];
  const list = getLiveSeries();
  return ids
    .map((id) => list.find((show) => show.id === id))
    .filter((show): show is Series => Boolean(show));
}

function withLocalFallback(remote: CompanionProvider): CompanionProvider {
  return {
    async reply(input) {
      try {
        return await remote.reply(input);
      } catch {
        return fallbackCompanionProvider.reply(input);
      }
    },
  };
}

export function createCompanionProvider(): CompanionProvider {
  const override = (process.env.EXPO_PUBLIC_COMPANION_URL ?? '').trim();
  if (override) {
    const token = (process.env.EXPO_PUBLIC_COMPANION_TOKEN ?? '').trim();
    return withLocalFallback(createHttpCompanionProvider(override, token ? { bearer: token } : {}));
  }
  if (apiEnabled) {
    return withLocalFallback(
      createHttpCompanionProvider(`${apiBase}/companion/messages`, { session: () => ensureGuest() }),
    );
  }
  return fallbackCompanionProvider;
}
