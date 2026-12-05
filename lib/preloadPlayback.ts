import { fetchPlayback } from '@/lib/api';
import { apiEnabled } from '@/lib/apiConfig';
import { warmHlsManifest } from '@/lib/manifestWarm';

type Entry = { url: string; expiresAt: number };

const cache = new Map<string, Entry>();
const inflight = new Map<string, Promise<string | null>>();

export function rememberPlaybackUrl(episodeId: string, url: string, expiresAt?: string | null) {
  const parsed = expiresAt ? Date.parse(expiresAt) : Date.now() + 30 * 60 * 1000;
  cache.set(episodeId, {
    url,
    expiresAt: Number.isFinite(parsed) ? parsed : Date.now() + 30 * 60 * 1000,
  });
}

export function peekPlaybackUrl(episodeId: string) {
  const hit = cache.get(episodeId);
  if (!hit) return null;
  if (hit.expiresAt <= Date.now() + 15_000) {
    cache.delete(episodeId);
    return null;
  }
  return hit.url;
}

export function loadPlaybackUrl(episodeId: string) {
  const cached = peekPlaybackUrl(episodeId);
  if (cached) return Promise.resolve(cached);
  const pending = inflight.get(episodeId);
  if (pending) return pending;
  const request = fetchPlayback(episodeId)
    .then((result) => {
      if (result?.status !== 'ready' || !result.url) return null;
      const parsed = result.expiresAt ? Date.parse(result.expiresAt) : Date.now() + 30 * 60 * 1000;
      cache.set(episodeId, {
        url: result.url,
        expiresAt: Number.isFinite(parsed) ? parsed : Date.now() + 30 * 60 * 1000,
      });
      return result.url;
    })
    .catch(() => null)
    .finally(() => {
      inflight.delete(episodeId);
    });
  inflight.set(episodeId, request);
  return request;
}

export function preloadUnlockedEpisode(episodeId: string, fallbackUrl: string, allowed: boolean) {
  if (!allowed) return;
  if (!apiEnabled) {
    if (fallbackUrl.includes('.m3u8')) void warmHlsManifest(fallbackUrl);
    return;
  }
  void loadPlaybackUrl(episodeId).then((url) => {
    if (url) void warmHlsManifest(url);
  });
}
