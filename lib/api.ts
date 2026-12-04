import type { Episode, Series } from '@/data/catalog';
import { apiBase, apiEnabled } from '@/lib/apiConfig';
import { ensureGuest, getToken } from '@/lib/session';

export { apiBase, apiEnabled };

export type ApiResult<T> = { ok: boolean; status: number; body: T };

export async function api<T>(path: string, init: RequestInit = {}, token?: string | null): Promise<ApiResult<T>> {
  const authToken = token === undefined ? await ensureGuest() : token;
  const headers = new Headers(init.headers);
  if (authToken) headers.set('authorization', `Bearer ${authToken}`);
  if (init.body && !headers.has('content-type')) headers.set('content-type', 'application/json');
  const response = await fetch(`${apiBase}${path}`, { ...init, headers });
  const body = (await response.json().catch(() => ({}))) as T;
  return { ok: response.ok, status: response.status, body };
}

export async function fetchHome(): Promise<{
  series: HomeSeries[];
  popularSearches: string[];
} | null> {
  if (!apiEnabled) return null;
  const response = await fetch(`${apiBase}/home`);
  if (!response.ok) return null;
  return (await response.json()) as { series: HomeSeries[]; popularSearches: string[] };
}

export type HomeSeries = Omit<Series, 'episodes'> & {
  episodes: Array<Omit<Episode, 'videoUrl'> & { videoUrl?: string }>;
};

export async function fetchPlayback(episodeId: string) {
  const token = getToken() ?? (await ensureGuest());
  if (!token) return null;
  const result = await api<{
    status: string;
    mode?: string;
    url?: string | null;
    expiresAt?: string | null;
    production?: boolean;
  }>(
    `/episodes/${encodeURIComponent(episodeId)}/playback`,
    {},
    token,
  );
  if (!result.ok && result.status !== 200) return null;
  return result.body;
}

