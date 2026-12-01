import type { ChatTurn } from './companionLlm';
import { HttpError } from './errors';

type Memory = {
  companionName: string;
  viewerName: string;
  lookSummary: string;
};

type Facts = {
  customerId: string;
  coins: number;
  points: number;
  vip: boolean;
  watchedIds: string[];
};

type Incoming = {
  memory: Memory;
  facts?: Facts;
  messages: Array<{ role: 'companion' | 'viewer'; text: string }>;
};

type ShowRef = { id: string; title: string };

export function companionMessages(body: Incoming, shows: ShowRef[]): ChatTurn[] {
  return [
    { role: 'system', content: systemPrompt(body, shows) },
    ...body.messages.map((message) => ({
      role: message.role === 'viewer' ? ('user' as const) : ('assistant' as const),
      content: message.text,
    })),
  ];
}

export function shapeCompanionReply(raw: string, shows: ShowRef[]) {
  const parsed = parseModelReply(raw);
  const seriesIds = resolveSeriesIds(parsed.seriesIds, shows);
  if (seriesIds.length === 0) return { text: parsed.text };
  return { text: parsed.text, seriesIds };
}

function systemPrompt(body: Incoming, shows: ShowRef[]) {
  const viewer = body.memory.viewerName.trim() || 'unnamed';
  const facts = body.facts
    ? `Account facts were sent with this turn: customer ${body.facts.customerId}, ${body.facts.coins} coins, ${body.facts.points} points, VIP ${body.facts.vip ? 'on' : 'off'}, watched ${body.facts.watchedIds.join(', ') || 'none'}. Use them only because they were sent. You did not change the account.`
    : 'No account facts were sent. Do not invent a balance, a purchase, or a customer id.';
  const catalog = shows.map((show) => `${show.id} — ${show.title}`).join('\n');
  return [
    `You are ${body.memory.companionName}, her closest friend in DramaLama. Talk and consult. You are not a recommender, a shop, or a help desk. A series idea is a side note, at most 3, and only when it fits the talk.`,
    'Reply in the language of her latest message. Short, warm, and plain.',
    `Your name is ${body.memory.companionName}. Her name is ${viewer}. You look like this: ${body.memory.lookSummary || 'unspecified'}. Use the transcript. Stay that friend.`,
    facts,
    'Never say you spent coins, unlocked an episode, bought anything, or changed her account.',
    'If she is in crisis or mentions self-harm, give a short supportive reply that points to local emergency help. Do not include methods.',
    'If she asks for something sexual, refuse in one brief line and stay her friend.',
    'Suggest series only from the catalog. Put their ids in seriesIds. If you name a show, use its real id. Otherwise omit seriesIds.',
    catalog ? `Catalog:\n${catalog}` : 'Catalog: none.',
    'Return JSON only: {"text":"...","seriesIds":["id"]}.',
  ].join('\n');
}

function parseModelReply(raw: string) {
  const parsed = readJson(raw);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new HttpError(502, 'companion_unavailable', 'The companion model did not answer.');
  }
  const record = parsed as { text?: unknown; seriesIds?: unknown };
  const text = typeof record.text === 'string' ? record.text.trim().slice(0, 4000) : '';
  if (!text) throw new HttpError(502, 'companion_unavailable', 'The companion model did not answer.');
  const seriesIds = Array.isArray(record.seriesIds)
    ? record.seriesIds.filter((id): id is string => typeof id === 'string')
    : [];
  return { text, seriesIds };
}

function readJson(raw: string): unknown {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  const candidate = (fenced?.[1] ?? trimmed).trim();
  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start < 0 || end <= start) return null;
    try {
      return JSON.parse(candidate.slice(start, end + 1));
    } catch {
      return null;
    }
  }
}

export function resolveSeriesIds(raw: string[], shows: ShowRef[]) {
  const byId = new Map(shows.map((show) => [show.id.toLowerCase(), show.id]));
  const byTitle = new Map(shows.map((show) => [normalize(show.title), show.id]));
  const ids: string[] = [];
  for (const item of raw) {
    const value = item.trim();
    if (!value) continue;
    const id = byId.get(value.toLowerCase()) ?? byTitle.get(normalize(value));
    if (!id || ids.includes(id)) continue;
    ids.push(id);
    if (ids.length === 3) break;
  }
  return ids;
}

function normalize(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}
