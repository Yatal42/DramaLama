import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { buildCatalog, seriesList as bundledSeries, setLiveSeries, type Series } from '@/data/catalog';
import { fetchHome, type HomeSeries } from '@/lib/api';
import { apiEnabled } from '@/lib/apiConfig';
import { episodeCoinPrice } from '@/lib/rewards';

type CatalogValue = ReturnType<typeof buildCatalog> & { source: 'local' | 'api' };

const CatalogContext = createContext<CatalogValue | null>(null);

function toSeries(row: HomeSeries): Series {
  const local = bundledSeries.find((item) => item.id === row.id);
  return {
    id: row.id,
    title: row.title,
    tagline: local?.tagline ?? row.tagline,
    synopsis: local?.synopsis ?? row.synopsis,
    genre: local?.genre ?? row.genre,
    tags: local?.tags ?? row.tags,
    badge: row.badge,
    poster: row.poster,
    views: row.views,
    likes: row.likes,
    rating: row.rating,
    accent: row.accent,
    episodes: row.episodes.map((episode) => ({
      id: episode.id,
      number: episode.number,
      title: episode.title,
      durationSec: episode.durationSec,
      videoUrl: episode.videoUrl ?? '',
    })),
    freeEpisodeCount: row.freeEpisodeCount,
    coinPrice: episodeCoinPrice,
    mature: row.mature,
  };
}

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [value, setValue] = useState<CatalogValue>(() => ({ ...buildCatalog(bundledSeries), source: 'local' }));

  useEffect(() => {
    if (!apiEnabled) return;
    let cancelled = false;
    fetchHome()
      .then((home) => {
        if (cancelled || !home?.series?.length) return;
        const next = buildCatalog(home.series.map(toSeries), home.popularSearches);
        setLiveSeries(next.seriesList);
        setValue({ ...next, source: 'api' });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const stable = useMemo(() => value, [value]);
  return <CatalogContext.Provider value={stable}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  const value = useContext(CatalogContext);
  if (!value) return { ...buildCatalog(bundledSeries), source: 'local' as const };
  return value;
}
