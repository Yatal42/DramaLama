import { episodeCoinPrice } from '../lib/rewards';

export type Episode = {
  id: string;
  number: number;
  title: string;
  durationSec: number;
  videoUrl: string;
  poster?: string;
};

export type Badge = 'Hot' | 'New' | 'Exclusive';

export type Series = {
  id: string;
  title: string;
  tagline: string;
  synopsis: string;
  genre: string;
  tags: string[];
  badge?: Badge;
  poster: string;
  views: number;
  likes: number;
  rating: number;
  accent: string;
  episodes: Episode[];
  freeEpisodeCount: number;
  coinPrice: number;
  mature?: boolean;
};

function driveVideo(fileId: string) {
  return `https://drive.usercontent.google.com/download?id=${fileId}&export=download`;
}

type SeriesInput = Omit<Series, 'episodes' | 'poster' | 'freeEpisodeCount' | 'coinPrice'> & {
  episodeTitles: string[];
  episodeVideoUrls: string[];
  episodeDurations: number[];
  freeEpisodeCount?: number;
  coinPrice?: number;
};

function build(input: SeriesInput): Series {
  const {
    episodeTitles,
    episodeVideoUrls,
    episodeDurations,
    freeEpisodeCount,
    coinPrice: _storedCoinPrice,
    ...rest
  } = input;
  void _storedCoinPrice;
  return {
    ...rest,
    freeEpisodeCount: freeEpisodeCount ?? 1,
    coinPrice: episodeCoinPrice,
    poster: `https://picsum.photos/seed/dramashorts-${input.id}/600/900`,
    episodes: episodeTitles.map((title, index) => {
      const number = index + 1;
      return {
        id: `${input.id}-${number}`,
        number,
        title,
        durationSec: episodeDurations[index] ?? 0,
        videoUrl: episodeVideoUrls[index],
      };
    }),
  };
}

const inputs: SeriesInput[] = [
  {
    id: 'ten-thousand-dollar-bet',
    title: 'The Ten Thousand Dollar Bet',
    tagline: 'A fallen heiress steals her family\'s codes back, and the heir who ruined them catches her.',
    synopsis:
      'A fallen heiress hiding under a fake name steals back her family\'s codes, and gets caught by the heir of the dynasty that ruined her.',
    genre: 'Romance',
    tags: ['Enemies to Lovers', 'Hidden Identity', 'Revenge'],
    badge: 'Exclusive',
    views: 0,
    likes: 0,
    rating: 0,
    accent: '#9C5A2E',
    episodeTitles: [
      'The Ten-Thousand Dollar Bet',
      'The Reckoning',
      'The Lockdown',
      'The Grand Exit',
      'The Penthouse Sanctuary',
      'The Terms of Surrender',
      'The Midnight Escape',
      'The Quad Confrontation',
      'The Computer Lab Aftermath',
    ],
    episodeDurations: [71, 72, 62, 63, 62, 62, 48, 62, 66],
    freeEpisodeCount: 1,
    coinPrice: 10,
    episodeVideoUrls: [
      driveVideo('13t3fWat6F-bw9R5DYIhr21d2aQvXrszt'),
      driveVideo('1zg4Jf9f0l0AuW1M0nTwF5ddYqPaR8Apu'),
      driveVideo('1LcH0HxoZ1U_QRGtjCgY5vrIQ_VQIaAro'),
      driveVideo('1YTXtjWmsAq6P-JN0RM3nm-MhyTf8m5PF'),
      driveVideo('1RHgfb8c5B3Pz_PI5FsRuG2_jzaHc465y'),
      driveVideo('1KmWAMYCoVYSGgowTs3-YLIwpKXTZbofD'),
      driveVideo('1GhY1xd6D-Mu_q59BV4GWYXndoU2EuHGk'),
      driveVideo('1xCeHKPYN6RCjbRY2oDZBdomr3wajRkgN'),
      driveVideo('1mt8BFHZQG4bFqREm-gdmFdoHUbphjQrk'),
    ],
  },
  {
    id: 'stolen-by-the-outlaw-elf',
    title: 'Stolen by the Outlaw Elf',
    tagline: 'An elf princess hires the outlaw sent to deliver her, and runs for the Wilds.',
    synopsis:
      'To escape a poisoned blood-bond wedding, an elf princess pays the outlaw hired to deliver her to smuggle her through the Wilds instead.',
    genre: 'Fantasy',
    tags: ['Runaway Princess', 'Forced Proximity', 'Slow Burn'],
    badge: 'Hot',
    views: 0,
    likes: 0,
    rating: 0,
    accent: '#5B3FA8',
    freeEpisodeCount: 1,
    coinPrice: 10,
    episodeTitles: [
      'The Citadel Heist',
      'Stolen by the Outlaw Elf',
      'The Hollow',
      'The Bioluminescent Thermal Lake',
      'The Mountain Shelter',
      'The Midnight Squall',
    ],
    episodeDurations: [87, 102, 100, 111, 118, 67],
    episodeVideoUrls: [
      driveVideo('1M99A8DjDohPqjF5eOTJnFBE-OJUQpZDi'),
      driveVideo('1JxrIv2BRwRWERItH5km3pRSdstHs6ZEk'),
      driveVideo('1miJPQOvHBvDqbBiAG2puI5MYZQWTfozX'),
      driveVideo('1lx_2LemqFUxbHFYLn8Z_eio7ZAkuc079'),
      driveVideo('1NO-DvR8G56m7dLHLKZr7qzF95lxaJKzk'),
      driveVideo('1tlubZRmFuC7jGsKS1F4fBNLk0pQUQt7s'),
    ],
  },
  {
    id: 'better-than-him',
    title: 'Better Than Him',
    tagline: 'She keeps cleaning up his messes, until the top of the class quietly steps in.',
    synopsis:
      'A Paris culinary student keeps cleaning up her boyfriend\'s messes, until the composed top of the class quietly steps in.',
    genre: 'Romance',
    tags: ['Love Triangle', 'Slow Burn', 'Campus Romance'],
    badge: 'New',
    views: 0,
    likes: 0,
    rating: 0,
    accent: '#B2344F',
    freeEpisodeCount: 1,
    coinPrice: 10,
    episodeTitles: ['Sweet Nothing'],
    episodeDurations: [146],
    episodeVideoUrls: [driveVideo('17HzVMu_Qne7Hnlt5JlzScmSed-kuLD9T')],
  },
];

export const seriesList: Series[] = inputs.map(build);

export const allGenres = 'All';

export type Category = {
  id: string;
  name: string;
  description: string;
  kind: 'genre' | 'collection';
  accent: string;
  series: Series[];
};

export const genreDescriptions: Record<string, string> = {
  Romance: 'Love, contracts, and broken hearts',
  Drama: 'Family secrets and big moments',
  Thriller: "Twists you won't see coming",
  Revenge: "They're back, and this time they have a plan",
  Fantasy: 'Outlaws, heists, and hidden places',
  Comedy: 'Light laughs for the end of the day',
};

export const eveningEpisodeLimit = 24;
export const sagaEpisodeMinimum = 45;

export type CollectionRule = {
  badge?: string;
  badges?: string[];
  maxEpisodes?: number;
  minEpisodes?: number;
};

export const collectionCatalog: {
  id: string;
  name: string;
  description: string;
  accent: string;
  rule: CollectionRule;
}[] = [
  {
    id: 'hot',
    name: 'Hot now',
    description: "What everyone's watching this week",
    accent: '#E0115A',
    rule: { badge: 'hot' },
  },
  {
    id: 'new',
    name: 'New & exclusive',
    description: 'Series that just landed',
    accent: '#5B3FA8',
    rule: { badges: ['new', 'exclusive'] },
  },
  {
    id: 'binge',
    name: 'One-evening binge',
    description: `Up to ${eveningEpisodeLimit} episodes, done in one evening`,
    accent: '#2F6B5E',
    rule: { maxEpisodes: eveningEpisodeLimit },
  },
  {
    id: 'saga',
    name: 'Long sagas',
    description: `${sagaEpisodeMinimum}+ episodes for when you don't want it to end`,
    accent: '#9C5A2E',
    rule: { minEpisodes: sagaEpisodeMinimum },
  },
];

function byViews(list: Series[]) {
  return [...list].sort((a, b) => b.views - a.views);
}

function isFresh(show: Series) {
  return show.badge === 'New' || show.badge === 'Exclusive';
}

function inCollection(show: Series, rule: CollectionRule) {
  const badge = show.badge?.toLowerCase();
  if (rule.badge && badge !== rule.badge) return false;
  if (rule.badges && !rule.badges.includes(badge ?? '')) return false;
  if (typeof rule.maxEpisodes === 'number' && show.episodes.length > rule.maxEpisodes) return false;
  if (typeof rule.minEpisodes === 'number' && show.episodes.length < rule.minEpisodes) return false;
  return Boolean(rule.badge || rule.badges || rule.maxEpisodes !== undefined || rule.minEpisodes !== undefined);
}

export const popularSearches = ['Elf', 'Outlaw', 'Bet', 'Heist', 'Penthouse', 'Hollow'];

function normalize(value: string) {
  return value
    .toLowerCase()
    .replace(/["'`’]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const searchIndex = seriesList.map((show) => ({
  show,
  title: normalize(show.title),
  tags: show.tags.map(normalize),
  genre: normalize(show.genre),
  text: normalize(`${show.tagline} ${show.synopsis}`),
}));

export type SearchBoost = {
  genres: string[];
  tropes: string[];
};

function wordsOf(value: string) {
  return value.split(' ').filter((word) => word.length >= 4);
}

function oneEditAway(left: string, right: string) {
  if (left === right) return true;
  if (Math.abs(left.length - right.length) > 1) return false;
  if (left.length === right.length) {
    let diffs = 0;
    for (let index = 0; index < left.length; index += 1) {
      if (left[index] !== right[index]) diffs += 1;
      if (diffs > 1) return false;
    }
    return diffs === 1;
  }
  const [shorter, longer] = left.length < right.length ? [left, right] : [right, left];
  let shortIndex = 0;
  let longIndex = 0;
  let skips = 0;
  while (shortIndex < shorter.length && longIndex < longer.length) {
    if (shorter[shortIndex] === longer[longIndex]) {
      shortIndex += 1;
      longIndex += 1;
    } else {
      skips += 1;
      longIndex += 1;
      if (skips > 1) return false;
    }
  }
  return true;
}

function typoScore(entry: (typeof searchIndex)[number], term: string) {
  if (term.length < 4) return 0;
  const words = [...wordsOf(entry.title), ...entry.tags.flatMap(wordsOf), ...wordsOf(entry.genre)];
  return words.some((word) => oneEditAway(word, term)) ? 20 : 0;
}

export function searchSeries(query: string, boost?: SearchBoost, list: Series[] = seriesList) {
  const index = list === seriesList ? searchIndex : list.map((show) => ({
    show,
    title: normalize(show.title),
    tags: show.tags.map(normalize),
    genre: normalize(show.genre),
    text: normalize(`${show.tagline} ${show.synopsis}`),
  }));
  const terms = normalize(query).split(' ').filter(Boolean);
  if (terms.length === 0) return [];
  const results: { show: Series; score: number }[] = [];
  for (const entry of index) {
    let score = 0;
    let matchedAll = true;
    for (const term of terms) {
      let termScore = 0;
      if (entry.title.startsWith(term)) termScore = 100;
      else if (entry.title.includes(term)) termScore = 70;
      else if (entry.tags.some((tag) => tag.includes(term))) termScore = 50;
      else if (entry.genre.includes(term)) termScore = 40;
      else if (entry.text.includes(term)) termScore = 15;
      else termScore = typoScore(entry, term);
      if (termScore === 0) {
        matchedAll = false;
        break;
      }
      score += termScore;
    }
    if (!matchedAll) continue;
    if (boost?.genres.includes(entry.show.genre)) score += 8;
    if (
      boost &&
      entry.show.tags.some((tag) =>
        boost.tropes.some((trope) => {
          const needle = normalize(trope);
          const hay = normalize(tag);
          return needle.length > 0 && (hay === needle || hay.includes(needle));
        }),
      )
    ) {
      score += 6;
    }
    results.push({ show: entry.show, score });
  }
  return results
    .sort((a, b) => b.score - a.score || b.show.views - a.show.views)
    .map((item) => item.show);
}

export function tagsIn(list: Series[]) {
  return Array.from(new Set(list.flatMap((item) => item.tags))).sort((a, b) => a.localeCompare(b));
}

export function hideMature(list: Series[], enabled: boolean) {
  return enabled ? list.filter((item) => !item.mature) : list;
}

export function matchesTags(show: { tags: string[] }, selected: string[]) {
  return selected.length === 0 || selected.every((tag) => show.tags.includes(tag));
}

export function nextEpisode(seriesId: string, episodeId: string, list: Series[] = seriesList) {
  const show = list.find((item) => item.id === seriesId);
  if (!show) return undefined;
  const index = show.episodes.findIndex((item) => item.id === episodeId);
  if (index < 0) return undefined;
  return show.episodes[index + 1];
}

export function buildCatalog(list: Series[], searches: string[] = popularSearches) {
  const genreNames = [allGenres, ...Array.from(new Set(list.map((item) => item.genre)))];
  const trendingList = [...list].sort((a, b) => b.views - a.views);
  const freshList = list.filter(isFresh);
  const genreCategoriesForList: Category[] = genreNames.slice(1).map((genre) => {
    const series = byViews(list.filter((item) => item.genre === genre));
    return {
      id: genre.toLowerCase(),
      name: genre,
      description: genreDescriptions[genre] ?? '',
      kind: 'genre' as const,
      accent: series[0]?.accent ?? '#444444',
      series,
    };
  });
  const collectionCategoriesForList: Category[] = collectionCatalog.map((item) => ({
    id: item.id,
    name: item.name,
    description: item.description,
    kind: 'collection' as const,
    accent: item.accent,
    series: byViews(list.filter((show) => inCollection(show, item.rule))),
  }));
  const categoryList = [...genreCategoriesForList, ...collectionCategoriesForList].filter((item) => item.series.length > 0);
  return {
    seriesList: list,
    allGenres,
    genres: genreNames,
    trending: trendingList,
    featured: trendingList.slice(0, 4),
    fresh: freshList,
    categories: categoryList,
    popularSearches: searches,
    getSeries: (id: string) => list.find((item) => item.id === id),
    getEpisode: (seriesId: string, episodeId: string) =>
      list.find((item) => item.id === seriesId)?.episodes.find((item) => item.id === episodeId),
    getCategory: (id: string) => categoryList.find((item) => item.id === id),
    getGenreCategory: (genre: string) => genreCategoriesForList.find((item) => item.name === genre),
    searchSeries: (query: string, boost?: SearchBoost) => searchSeries(query, boost, list),
    tagsIn,
    hideMature,
    matchesTags,
    nextEpisode: (seriesId: string, episodeId: string) => nextEpisode(seriesId, episodeId, list),
  };
}

const bundled = buildCatalog(seriesList);

export const genres = bundled.genres;
export const trending = bundled.trending;
export const featured = bundled.featured;
export const fresh = bundled.fresh;
export const categories = bundled.categories;
export const getSeries = bundled.getSeries;
export const getEpisode = bundled.getEpisode;
export const getCategory = bundled.getCategory;
export const getGenreCategory = bundled.getGenreCategory;

let liveSeries: Series[] | null = null;

export function setLiveSeries(list: Series[] | null) {
  liveSeries = list;
}

export function getLiveSeries() {
  return liveSeries ?? seriesList;
}
