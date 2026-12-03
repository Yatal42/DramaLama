import path from 'node:path';

import { sql } from 'drizzle-orm';

import { collectionCatalog, genreDescriptions, popularSearches as demoSearches, seriesList } from '../../../data/catalog';
import { coinPacks, firstPurchaseBonus, vipPlans } from '../../../data/store';
import { getDatabase } from '../db/client';
import { migrateDatabase } from '../db/migrate';
import {
  collections,
  episodes,
  genres,
  homeRows,
  popularSearches,
  products,
  seasons,
  series,
  seriesTags,
  tags,
} from '../db/schema';

const collectionSeed = collectionCatalog.map((item) => ({
  id: item.id,
  title: item.name,
  description: item.description,
  accent: item.accent,
  rule: item.rule,
}));

const muxPlaybackIds: Record<string, string> = {
  'ten-thousand-dollar-bet-1': 'd6oTAK6bQar5i8IqIanznGY0000vQYfQ5mz001vupYhNHY',
  'ten-thousand-dollar-bet-2': 'bOi7gWIHg9G9j7aqqS1Q7naq02luFh4PIfZFy102JSWlI',
  'ten-thousand-dollar-bet-3': 'UaJwBknY01PSoNhWJSH02018uDhLpQkSxmGnPouUoaMdWM',
  'ten-thousand-dollar-bet-4': '02JIxSr02UbyNnW8dHLKhG01o1Vzcv9mViW1ln3imxhIPg',
  'ten-thousand-dollar-bet-5': '01PmflS9s8aPwPqJASps9BIy8cbiY4wUz0192Nsa2SUrk',
  'ten-thousand-dollar-bet-6': '9XqHfcsfUViucMcYq019A2eqPatR2OBKiJ300F8u4eswo',
  'ten-thousand-dollar-bet-7': '3LRuQuaZB02m2zgeI68g46FFDPakqmb301xBuMrdFc2os',
  'ten-thousand-dollar-bet-8': 'N8fo4G027v5y5JD9GfYBrW1D5mjTcRmLIJZGkynunaZo',
  'ten-thousand-dollar-bet-9': '7wUKwzWLGNc00DSQTjujR4Jzcz6saUzEDnlAfqHbHnzU',
  'stolen-by-the-outlaw-elf-1': '0237BvSQYKQmsZCwP3dbyTPbbDKYHIiAqPLUtgMMKoOY',
  'stolen-by-the-outlaw-elf-2': 'IEqpqld8P4BNNiQF32cig7i6HG01FMglFwj01SimVkz9k',
  'stolen-by-the-outlaw-elf-3': '2ETpDzlyOlspCWYwrG4ptV01faeYT31C7a6lk9on12024',
  'stolen-by-the-outlaw-elf-4': '74k8Clp01FXc2dNaqMYfnDExhvT01005NxlM3g6ngNfpos',
  'stolen-by-the-outlaw-elf-5': 'gyGdY00D5lGKENFT8KwTviTFMQZR2Op5IxbFjXKJ2SEA',
  'stolen-by-the-outlaw-elf-6': 'ceagDwhIL9XAtbSm4OWyJNT7PVgy76Do3Sct1Euu02Yk',
  'better-than-him-1': 'RHJVdmw312vZUxNeCfdQrxGzjFHLsWXTZTxYhocurN8',
};

export async function seedCatalog() {
  const { db } = await getDatabase();
  const genreNames = [...new Set(seriesList.map((show) => show.genre))];
  await db
    .insert(genres)
    .values(
      genreNames.map((name) => ({
        id: name.toLowerCase(),
        name,
        description: genreDescriptions[name] ?? '',
        accent: seriesList.find((show) => show.genre === name)?.accent ?? '#444444',
      })),
    )
    .onConflictDoUpdate({
      target: genres.id,
      set: {
        name: sql`excluded.name`,
        description: sql`excluded.description`,
        accent: sql`excluded.accent`,
      },
    });

  const tagNames = [...new Set(seriesList.flatMap((show) => show.tags))];
  if (tagNames.length) {
    await db
      .insert(tags)
      .values(tagNames.map((name) => ({ id: slug(name), name })))
      .onConflictDoUpdate({ target: tags.id, set: { name: sql`excluded.name` } });
  }

  await db
    .insert(series)
    .values(
      seriesList.map((show) => ({
        id: show.id,
        slug: show.id,
        title: show.title,
        tagline: show.tagline,
        synopsis: show.synopsis,
        posterUrl: show.poster,
        bannerUrl: `https://picsum.photos/seed/dramashorts-banner-${show.id}/1280/720`,
        genreId: show.genre.toLowerCase(),
        badge: show.badge?.toLowerCase() ?? null,
        rating: show.rating,
        contentRating: show.mature ? 'mature' : 'all',
        freeEpisodeCount: show.freeEpisodeCount,
        coinPrice: show.coinPrice,
        viewCount: show.views,
        likeCount: show.likes,
        accent: show.accent,
        status: 'live',
      })),
    )
    .onConflictDoUpdate({
      target: series.id,
      set: {
        title: sql`excluded.title`,
        tagline: sql`excluded.tagline`,
        synopsis: sql`excluded.synopsis`,
        posterUrl: sql`excluded.poster_url`,
        bannerUrl: sql`excluded.banner_url`,
        genreId: sql`excluded.genre_id`,
        badge: sql`excluded.badge`,
        rating: sql`excluded.rating`,
        contentRating: sql`excluded.content_rating`,
        freeEpisodeCount: sql`excluded.free_episode_count`,
        coinPrice: sql`excluded.coin_price`,
        viewCount: sql`excluded.view_count`,
        likeCount: sql`excluded.like_count`,
        accent: sql`excluded.accent`,
        status: sql`excluded.status`,
      },
    });

  const tagLinks = seriesList.flatMap((show) => show.tags.map((tag) => ({ seriesId: show.id, tagId: slug(tag) })));
  if (tagLinks.length) {
    await db.insert(seriesTags).values(tagLinks).onConflictDoNothing();
  }

  await db
    .insert(seasons)
    .values(seriesList.map((show) => ({ id: `${show.id}-s1`, seriesId: show.id, number: 1, title: 'Season 1' })))
    .onConflictDoNothing();

  const episodeRows = seriesList.flatMap((show) =>
    show.episodes.map((episode) => ({
      id: episode.id,
      seriesId: show.id,
      seasonId: `${show.id}-s1`,
      number: episode.number,
      title: episode.title,
      durationSec: episode.durationSec,
      muxPlaybackId: muxPlaybackIds[episode.id] ?? null,
      devPlaybackUrl: muxPlaybackIds[episode.id] ? null : episode.videoUrl,
      subtitleTracks: [] as string[],
    })),
  );
  for (let index = 0; index < episodeRows.length; index += 100) {
    await db
      .insert(episodes)
      .values(episodeRows.slice(index, index + 100))
      .onConflictDoUpdate({
        target: episodes.id,
        set: {
          title: sql`excluded.title`,
          durationSec: sql`excluded.duration_sec`,
          muxPlaybackId: sql`COALESCE(excluded.mux_playback_id, ${episodes.muxPlaybackId})`,
          devPlaybackUrl: sql`excluded.dev_playback_url`,
        },
      });
  }

  await db
    .insert(collections)
    .values(collectionSeed)
    .onConflictDoUpdate({
      target: collections.id,
      set: {
        title: sql`excluded.title`,
        description: sql`excluded.description`,
        accent: sql`excluded.accent`,
        rule: sql`excluded.rule`,
      },
    });

  const ranked = [...seriesList].sort((a, b) => b.views - a.views);
  const rowSeed = [
    ...ranked.slice(0, 4).map((show, index) => ({
      id: `hero-${index}`,
      position: index,
      type: 'hero',
      refId: show.id,
      title: show.title,
      active: true,
    })),
    { id: 'row-trending', position: 10, type: 'trending', refId: null, title: 'Trending', active: true },
    { id: 'row-new', position: 11, type: 'new', refId: null, title: 'New', active: true },
    ...genreNames.map((name, index) => ({
      id: `row-genre-${name.toLowerCase()}`,
      position: 20 + index,
      type: 'genre',
      refId: name.toLowerCase(),
      title: name,
      active: true,
    })),
    ...collectionSeed.map((item, index) => ({
      id: `row-collection-${item.id}`,
      position: 40 + index,
      type: 'collection',
      refId: item.id,
      title: item.title,
      active: true,
    })),
  ];
  await db
    .insert(homeRows)
    .values(rowSeed)
    .onConflictDoUpdate({
      target: homeRows.id,
      set: {
        position: sql`excluded.position`,
        type: sql`excluded.type`,
        refId: sql`excluded.ref_id`,
        title: sql`excluded.title`,
        active: sql`excluded.active`,
      },
    });

  await db
    .insert(popularSearches)
    .values(demoSearches.map((term, position) => ({ term, position })))
    .onConflictDoUpdate({ target: popularSearches.term, set: { position: sql`excluded.position` } });

  const productRows = [
    ...coinPacks.map((pack) => ({
      id: pack.id,
      storeProductId: pack.id,
      type: 'coin_pack',
      title: pack.title,
      priceLabel: pack.price,
      coins: pack.coins ?? 0,
      bonusCoins: pack.bonusCoins ?? 0,
      points: 0,
      firstPurchaseBonus,
      periodDays: null,
    })),
    ...vipPlans.map((plan) => ({
      id: plan.id,
      storeProductId: plan.id,
      type: 'subscription',
      title: plan.title,
      priceLabel: plan.price,
      coins: 0,
      bonusCoins: 0,
      points: 0,
      firstPurchaseBonus: 0,
      periodDays: plan.vipDays ?? null,
    })),
  ];
  await db
    .insert(products)
    .values(productRows)
    .onConflictDoUpdate({
      target: products.id,
      set: {
        storeProductId: sql`excluded.store_product_id`,
        type: sql`excluded.type`,
        title: sql`excluded.title`,
        priceLabel: sql`excluded.price_label`,
        coins: sql`excluded.coins`,
        bonusCoins: sql`excluded.bonus_coins`,
        firstPurchaseBonus: sql`excluded.first_purchase_bonus`,
        periodDays: sql`excluded.period_days`,
      },
    });
}

function slug(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

const invoked = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (invoked.endsWith(`${path.sep}run.ts`) || invoked.endsWith(`${path.sep}seed.ts`)) {
  migrateDatabase()
    .then(() => seedCatalog())
    .then(() => {
      console.log('Seeded catalog from data/catalog.ts');
    })
    .catch((error: unknown) => {
      console.error(error);
      process.exitCode = 1;
    });
}
