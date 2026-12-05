import { asc, eq } from 'drizzle-orm';

import { episodeCoinPrice } from '../../../lib/rewards';
import type { AppDatabase } from '../db/client';
import { collections, episodes, genres, homeRows, popularSearches, series, seriesTags, tags } from '../db/schema';

const badgeLabel = { hot: 'Hot', new: 'New', exclusive: 'Exclusive' } as const;

export type EpisodeDto = {
  id: string;
  number: number;
  title: string;
  durationSec: number;
  videoUrl: string;
};

export type SeriesDto = {
  id: string;
  title: string;
  tagline: string;
  synopsis: string;
  genre: string;
  tags: string[];
  badge?: 'Hot' | 'New' | 'Exclusive';
  poster: string;
  banner: string;
  views: number;
  likes: number;
  rating: number;
  accent: string;
  episodes: EpisodeDto[];
  freeEpisodeCount: number;
  coinPrice: number;
  mature?: boolean;
  status: string;
};

export type CategoryDto = {
  id: string;
  name: string;
  description: string;
  kind: 'genre' | 'collection';
  accent: string;
  series: SeriesDto[];
};

type Rule = { badge?: string; badges?: string[]; maxEpisodes?: number; minEpisodes?: number };

export async function loadCatalog(db: AppDatabase) {
  const genreRows = await db.select().from(genres);
  const tagRows = await db.select().from(tags);
  const linkRows = await db.select().from(seriesTags);
  const seriesRows = await db.select().from(series).where(eq(series.status, 'live'));
  const episodeRows = await db.select().from(episodes).orderBy(asc(episodes.number));
  const genreById = new Map(genreRows.map((row) => [row.id, row]));
  const tagById = new Map(tagRows.map((row) => [row.id, row.name]));
  const tagsBySeries = new Map<string, string[]>();
  for (const link of linkRows) {
    const name = tagById.get(link.tagId);
    if (!name) continue;
    const list = tagsBySeries.get(link.seriesId) ?? [];
    list.push(name);
    tagsBySeries.set(link.seriesId, list);
  }
  const episodesBySeries = new Map<string, EpisodeDto[]>();
  for (const episode of episodeRows) {
    const list = episodesBySeries.get(episode.seriesId) ?? [];
    list.push({
      id: episode.id,
      number: episode.number,
      title: episode.title,
      durationSec: episode.durationSec,
      videoUrl: '',
    });
    episodesBySeries.set(episode.seriesId, list);
  }
  const shows: SeriesDto[] = seriesRows.map((row) => {
    const genre = genreById.get(row.genreId);
    const badge = row.badge && row.badge in badgeLabel ? badgeLabel[row.badge as keyof typeof badgeLabel] : undefined;
    return {
      id: row.id,
      title: row.title,
      tagline: row.tagline,
      synopsis: row.synopsis,
      genre: genre?.name ?? '',
      tags: tagsBySeries.get(row.id) ?? [],
      badge,
      poster: row.posterUrl,
      banner: row.bannerUrl,
      views: row.viewCount,
      likes: row.likeCount,
      rating: row.rating,
      accent: row.accent,
      episodes: episodesBySeries.get(row.id) ?? [],
      freeEpisodeCount: row.freeEpisodeCount,
      coinPrice: episodeCoinPrice,
      mature: row.contentRating === 'mature' ? true : undefined,
      status: row.status,
    };
  });
  return shows.sort((a, b) => b.views - a.views);
}

export function matchesRule(show: SeriesDto, rule: Rule | null) {
  if (!rule) return false;
  const badge = show.badge?.toLowerCase();
  if (rule.badge && badge !== rule.badge) return false;
  if (rule.badges && !rule.badges.includes(badge ?? '')) return false;
  if (typeof rule.maxEpisodes === 'number' && show.episodes.length > rule.maxEpisodes) return false;
  if (typeof rule.minEpisodes === 'number' && show.episodes.length < rule.minEpisodes) return false;
  return true;
}

export async function loadHome(db: AppDatabase) {
  const shows = await loadCatalog(db);
  const byId = new Map(shows.map((show) => [show.id, show]));
  const rows = await db.select().from(homeRows).orderBy(asc(homeRows.position));
  const now = Date.now();
  const active = rows.filter((row) => {
    if (!row.active) return false;
    if (row.startsAt && row.startsAt.getTime() > now) return false;
    if (row.endsAt && row.endsAt.getTime() <= now) return false;
    return true;
  });
  const searches = await db.select().from(popularSearches).orderBy(asc(popularSearches.position));
  const collectionRows = await db.select().from(collections);
  const rules = new Map(collectionRows.map((row) => [row.id, (row.rule ?? null) as Rule | null]));
  return {
    series: shows,
    popularSearches: searches.map((row) => row.term),
    rows: active.map((row) => ({
      id: row.id,
      position: row.position,
      type: row.type,
      title: row.title,
      refId: row.refId,
      series: seriesForRow(row.type, row.refId, shows, byId, rules),
    })),
  };
}

function seriesForRow(
  type: string,
  refId: string | null,
  shows: SeriesDto[],
  byId: Map<string, SeriesDto>,
  rules: Map<string, Rule | null>,
) {
  if (type === 'hero' && refId) {
    const show = byId.get(refId);
    return show ? [show] : [];
  }
  if (type === 'trending') return shows;
  if (type === 'new') return shows.filter((show) => show.badge === 'New' || show.badge === 'Exclusive');
  if (type === 'genre' && refId) return shows.filter((show) => show.genre.toLowerCase() === refId);
  if (type === 'collection' && refId) return shows.filter((show) => matchesRule(show, rules.get(refId) ?? null));
  return [];
}

export function sortShows(list: SeriesDto[], sort: string) {
  const copy = [...list];
  if (sort === 'rating') return copy.sort((a, b) => b.rating - a.rating || b.views - a.views);
  if (sort === 'shortest' || sort === 'short') return copy.sort((a, b) => a.episodes.length - b.episodes.length);
  return copy.sort((a, b) => b.views - a.views);
}
