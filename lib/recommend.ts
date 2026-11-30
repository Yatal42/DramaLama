import type { Taste } from '@/context/Wallet';
import { eveningEpisodeLimit, hideMature, sagaEpisodeMinimum, type Series } from '@/data/catalog';

export function seriesIdFromEpisode(episodeId: string, list: Series[]) {
  return list.find((show) => show.episodes.some((episode) => episode.id === episodeId))?.id;
}

export function recommendedSeries(input: {
  series: Series[];
  taste: Taste;
  personalization: boolean;
  hideMatureContent: boolean;
  finishedIds: string[];
  likedEpisodeIds: string[];
}): Series[] {
  if (!input.personalization) return [];
  const likedSeries = input.likedEpisodeIds.flatMap((id) => {
    const seriesId = seriesIdFromEpisode(id, input.series);
    return seriesId ? [seriesId] : [];
  });
  const hasSignal =
    input.taste.completed ||
    input.taste.genres.length > 0 ||
    input.taste.tropes.length > 0 ||
    input.finishedIds.length > 0 ||
    likedSeries.length > 0;
  if (!hasSignal) return [];

  const genres = new Set(input.taste.genres);
  const tropes = new Set(input.taste.tropes.map((item) => item.toLowerCase()));
  const disliked = new Set(input.taste.disliked.map((item) => item.toLowerCase()));
  for (const id of [...input.finishedIds, ...likedSeries]) {
    const show = input.series.find((item) => item.id === id);
    if (show) genres.add(show.genre);
  }

  return hideMature(input.series, input.hideMatureContent)
    .filter((show) => !input.finishedIds.includes(show.id))
    .filter((show) => !show.tags.some((tag) => disliked.has(tag.toLowerCase())))
    .map((show) => {
      let score = 0;
      if (genres.has(show.genre)) score += 3;
      for (const tag of show.tags) {
        if (tropes.has(tag.toLowerCase())) score += 2;
      }
      if (input.taste.length === 'short' && show.episodes.length <= eveningEpisodeLimit) score += 1;
      if (input.taste.length === 'long' && show.episodes.length >= sagaEpisodeMinimum) score += 1;
      return { show, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || b.show.views - a.show.views)
    .slice(0, 8)
    .map((item) => item.show);
}
