import { asc } from 'drizzle-orm';
import { Hono } from 'hono';

import { loadCatalog, loadHome, matchesRule, sortShows } from '../catalog/load';
import { getDatabase } from '../db/client';
import { collections, genres, popularSearches } from '../db/schema';
import { HttpError } from '../lib/errors';
import { cursorOffset } from '../lib/http';

export const catalogRoutes = new Hono();

catalogRoutes.get('/home', async (c) => {
  const { db } = await getDatabase();
  return c.json(await loadHome(db));
});

catalogRoutes.get('/feed', async (c) => {
  const { db } = await getDatabase();
  const shows = await loadCatalog(db);
  const start = cursorOffset(c.req.query('cursor'));
  const page = shows.slice(start, start + 8);
  const next = start + page.length < shows.length ? String(start + page.length) : null;
  return c.json({
    items: page.flatMap((show) => {
      const episode = show.episodes[0];
      return episode ? [{ series: show, episode }] : [];
    }),
    nextCursor: next,
  });
});

catalogRoutes.get('/series/:id', async (c) => {
  const show = await oneSeries(c.req.param('id'));
  return c.json(show);
});

catalogRoutes.get('/series/:id/episodes', async (c) => {
  const show = await oneSeries(c.req.param('id'));
  return c.json({ seriesId: show.id, episodes: show.episodes });
});

catalogRoutes.get('/categories', async (c) => {
  const categories = await allCategories();
  return c.json({ categories });
});

catalogRoutes.get('/categories/:id', async (c) => {
  const sort = c.req.query('sort') ?? 'popular';
  const categories = await allCategories();
  const category = categories.find((item) => item.id === c.req.param('id'));
  if (!category) throw new HttpError(404, 'not_found', 'Category not found.');
  return c.json({ ...category, series: sortShows(category.series, sort) });
});

catalogRoutes.get('/search/popular', async (c) => {
  const { db } = await getDatabase();
  const rows = await db.select().from(popularSearches).orderBy(asc(popularSearches.position));
  return c.json({ terms: rows.map((row) => row.term) });
});

async function oneSeries(id: string) {
  const { db } = await getDatabase();
  const shows = await loadCatalog(db);
  const show = shows.find((item) => item.id === id);
  if (!show) throw new HttpError(404, 'not_found', 'Series not found.');
  return show;
}

async function allCategories() {
  const { db } = await getDatabase();
  const shows = await loadCatalog(db);
  const genreRows = await db.select().from(genres).orderBy(asc(genres.name));
  const collectionRows = await db.select().from(collections);
  const genreCategories = genreRows
    .map((genre) => ({
      id: genre.id,
      name: genre.name,
      description: genre.description,
      kind: 'genre' as const,
      accent: genre.accent,
      series: shows.filter((show) => show.genre === genre.name),
    }))
    .filter((item) => item.series.length > 0);
  const collectionCategories = collectionRows
    .map((collection) => ({
      id: collection.id,
      name: collection.title,
      description: collection.description,
      kind: 'collection' as const,
      accent: collection.accent,
      series: shows.filter((show) =>
        matchesRule(show, collection.rule as { badge?: string; badges?: string[]; maxEpisodes?: number; minEpisodes?: number } | null),
      ),
    }))
    .filter((item) => item.series.length > 0);
  return [...genreCategories, ...collectionCategories];
}
