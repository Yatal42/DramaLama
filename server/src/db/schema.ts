import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  real,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

const time = { withTimezone: true, mode: 'date' } as const;

export const users = pgTable('users', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: text('image'),
  isAnonymous: boolean('is_anonymous').default(false),
  customerId: text('customer_id').notNull().unique(),
  country: text('country'),
  timeZone: text('time_zone'),
  ageConfirmed: boolean('age_confirmed').notNull().default(false),
  matureFilter: boolean('mature_filter').notNull().default(false),
  autoUnlock: boolean('auto_unlock').notNull().default(false),
  notificationsEnabled: boolean('notifications_enabled').notNull().default(true),
  createdAt: timestamp('created_at', time).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', time).notNull().defaultNow().$onUpdate(() => new Date()),
  deletedAt: timestamp('deleted_at', time),
});

export const sessions = pgTable('sessions', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expires_at', time).notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('created_at', time).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', time).notNull().defaultNow(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
});

export const accounts = pgTable(
  'auth_identities',
  {
    id: text('id').primaryKey(),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: timestamp('access_token_expires_at', time),
    refreshTokenExpiresAt: timestamp('refresh_token_expires_at', time),
    scope: text('scope'),
    password: text('password'),
    createdAt: timestamp('created_at', time).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', time).notNull().defaultNow(),
  },
  (table) => [uniqueIndex('auth_identities_provider').on(table.providerId, table.accountId)],
);

export const verifications = pgTable('verifications', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expires_at', time).notNull(),
  createdAt: timestamp('created_at', time).defaultNow(),
  updatedAt: timestamp('updated_at', time).defaultNow(),
});

export const adminUsers = pgTable('admin_users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  role: text('role').notNull(),
  createdAt: timestamp('created_at', time).notNull().defaultNow(),
});

export const devices = pgTable('devices', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  platform: text('platform').notNull(),
  appVersion: text('app_version'),
  pushToken: text('push_token'),
  attStatus: text('att_status'),
  lastSeenAt: timestamp('last_seen_at', time).notNull().defaultNow(),
});

export const attributions = pgTable('attributions', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  source: text('source').notNull(),
  mediaSource: text('media_source'),
  campaign: text('campaign'),
  targetSeriesId: text('target_series_id'),
  targetEpisodeId: text('target_episode_id'),
  raw: jsonb('raw'),
  createdAt: timestamp('created_at', time).notNull().defaultNow(),
});

export const genres = pgTable('genres', {
  id: text('id').primaryKey(),
  name: text('name').notNull().unique(),
  description: text('description').notNull().default(''),
  accent: text('accent').notNull().default('#444444'),
});

export const tags = pgTable('tags', {
  id: text('id').primaryKey(),
  name: text('name').notNull().unique(),
});

export const series = pgTable('series', {
  id: text('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  tagline: text('tagline').notNull().default(''),
  synopsis: text('synopsis').notNull().default(''),
  posterUrl: text('poster_url').notNull(),
  bannerUrl: text('banner_url').notNull(),
  genreId: text('genre_id')
    .notNull()
    .references(() => genres.id),
  badge: text('badge'),
  rating: real('rating').notNull().default(0),
  contentRating: text('content_rating').notNull().default('all'),
  freeEpisodeCount: integer('free_episode_count').notNull().default(5),
  coinPrice: integer('coin_price').notNull().default(10),
  viewCount: integer('view_count').notNull().default(0),
  likeCount: integer('like_count').notNull().default(0),
  accent: text('accent').notNull().default('#444444'),
  credits: jsonb('credits'),
  status: text('status').notNull().default('draft'),
  releaseAt: timestamp('release_at', time),
  createdAt: timestamp('created_at', time).notNull().defaultNow(),
});

export const seriesTags = pgTable(
  'series_tags',
  {
    seriesId: text('series_id')
      .notNull()
      .references(() => series.id, { onDelete: 'cascade' }),
    tagId: text('tag_id')
      .notNull()
      .references(() => tags.id, { onDelete: 'cascade' }),
  },
  (table) => [uniqueIndex('series_tags_pair').on(table.seriesId, table.tagId)],
);

export const seasons = pgTable('seasons', {
  id: text('id').primaryKey(),
  seriesId: text('series_id')
    .notNull()
    .references(() => series.id, { onDelete: 'cascade' }),
  number: integer('number').notNull(),
  title: text('title'),
});

export const episodes = pgTable(
  'episodes',
  {
    id: text('id').primaryKey(),
    seriesId: text('series_id')
      .notNull()
      .references(() => series.id, { onDelete: 'cascade' }),
    seasonId: text('season_id').references(() => seasons.id, { onDelete: 'set null' }),
    number: integer('number').notNull(),
    title: text('title').notNull(),
    durationSec: integer('duration_sec').notNull(),
    muxAssetId: text('mux_asset_id'),
    muxPlaybackId: text('mux_playback_id'),
    devPlaybackUrl: text('dev_playback_url'),
    subtitleTracks: jsonb('subtitle_tracks').$type<string[]>().notNull().default([]),
    coinPriceOverride: integer('coin_price_override'),
    releaseAt: timestamp('release_at', time),
  },
  (table) => [uniqueIndex('episodes_series_number').on(table.seriesId, table.number)],
);

export const assetProvenance = pgTable('asset_provenance', {
  id: text('id').primaryKey(),
  episodeId: text('episode_id')
    .notNull()
    .references(() => episodes.id, { onDelete: 'cascade' }),
  tool: text('tool').notNull(),
  modelVersion: text('model_version').notNull(),
  planOrTerms: text('plan_or_terms').notNull(),
  generatedAt: timestamp('generated_at', time),
  notes: text('notes'),
});

export const collections = pgTable('collections', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  description: text('description').notNull().default(''),
  accent: text('accent').notNull().default('#444444'),
  rule: jsonb('rule').$type<Record<string, unknown>>(),
  createdAt: timestamp('created_at', time).notNull().defaultNow(),
});

export const collectionSeries = pgTable(
  'collection_series',
  {
    collectionId: text('collection_id')
      .notNull()
      .references(() => collections.id, { onDelete: 'cascade' }),
    seriesId: text('series_id')
      .notNull()
      .references(() => series.id, { onDelete: 'cascade' }),
    position: integer('position').notNull().default(0),
  },
  (table) => [uniqueIndex('collection_series_pair').on(table.collectionId, table.seriesId)],
);

export const homeRows = pgTable('home_rows', {
  id: text('id').primaryKey(),
  position: integer('position').notNull(),
  type: text('type').notNull(),
  refId: text('ref_id'),
  title: text('title').notNull().default(''),
  active: boolean('active').notNull().default(true),
  startsAt: timestamp('starts_at', time),
  endsAt: timestamp('ends_at', time),
});

export const popularSearches = pgTable('popular_searches', {
  term: text('term').primaryKey(),
  position: integer('position').notNull(),
});

export const watchProgress = pgTable(
  'watch_progress',
  {
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    seriesId: text('series_id')
      .notNull()
      .references(() => series.id, { onDelete: 'cascade' }),
    episodeId: text('episode_id')
      .notNull()
      .references(() => episodes.id, { onDelete: 'cascade' }),
    positionSec: real('position_sec').notNull().default(0),
    completed: boolean('completed').notNull().default(false),
    updatedAt: timestamp('updated_at', time).notNull().defaultNow(),
  },
  (table) => [uniqueIndex('watch_progress_user_series').on(table.userId, table.seriesId)],
);

export const saves = pgTable(
  'saves',
  {
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    seriesId: text('series_id')
      .notNull()
      .references(() => series.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', time).notNull().defaultNow(),
  },
  (table) => [uniqueIndex('saves_user_series').on(table.userId, table.seriesId)],
);

export const likes = pgTable(
  'likes',
  {
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    episodeId: text('episode_id')
      .notNull()
      .references(() => episodes.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', time).notNull().defaultNow(),
  },
  (table) => [uniqueIndex('likes_user_episode').on(table.userId, table.episodeId)],
);

export const wallets = pgTable('wallets', {
  userId: text('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'restrict' }),
  paidCoins: integer('paid_coins').notNull().default(0),
  bonusCoins: integer('bonus_coins').notNull().default(0),
  points: integer('points').notNull().default(0),
  bonusExpiresAt: timestamp('bonus_expires_at', time),
  welcomePopupPending: boolean('welcome_popup_pending').notNull().default(false),
});

export const checkins = pgTable(
  'checkins',
  {
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    localDate: text('local_date').notNull(),
    streak: integer('streak').notNull(),
    pointsGranted: integer('points_granted').notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.localDate] })],
);

export const ownedSkins = pgTable(
  'owned_skins',
  {
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    skinId: text('skin_id').notNull(),
    slot: text('slot').notNull(),
    equipped: boolean('equipped').notNull().default(false),
    createdAt: timestamp('created_at', time).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.skinId] })],
);

export const ledgerEntries = pgTable('ledger_entries', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'restrict' }),
  currency: text('currency').notNull(),
  amount: integer('amount').notNull(),
  reason: text('reason').notNull(),
  refType: text('ref_type'),
  refId: text('ref_id'),
  idempotencyKey: text('idempotency_key').notNull().unique(),
  reversesEntryId: text('reverses_entry_id'),
  createdAt: timestamp('created_at', time).notNull().defaultNow(),
});

export const entitlements = pgTable(
  'entitlements',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    episodeId: text('episode_id')
      .notNull()
      .references(() => episodes.id, { onDelete: 'restrict' }),
    source: text('source').notNull(),
    ledgerEntryId: text('ledger_entry_id'),
    createdAt: timestamp('created_at', time).notNull().defaultNow(),
  },
  (table) => [uniqueIndex('entitlements_user_episode').on(table.userId, table.episodeId)],
);

export const products = pgTable('products', {
  id: text('id').primaryKey(),
  storeProductId: text('store_product_id').notNull(),
  type: text('type').notNull(),
  title: text('title').notNull(),
  priceLabel: text('price_label').notNull().default(''),
  coins: integer('coins').notNull().default(0),
  bonusCoins: integer('bonus_coins').notNull().default(0),
  points: integer('points').notNull().default(0),
  firstPurchaseBonus: integer('first_purchase_bonus').notNull().default(0),
  periodDays: integer('period_days'),
});

export const purchases = pgTable('purchases', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'restrict' }),
  store: text('store').notNull(),
  productId: text('product_id')
    .notNull()
    .references(() => products.id),
  storeTransactionId: text('store_transaction_id').notNull().unique(),
  type: text('type').notNull(),
  status: text('status').notNull(),
  amount: real('amount'),
  currency: text('currency'),
  raw: jsonb('raw'),
  createdAt: timestamp('created_at', time).notNull().defaultNow(),
});

export const subscriptions = pgTable('subscriptions', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'restrict' })
    .unique(),
  productId: text('product_id')
    .notNull()
    .references(() => products.id),
  status: text('status').notNull(),
  periodEnd: timestamp('period_end', time).notNull(),
  willRenew: boolean('will_renew').notNull().default(true),
  store: text('store').notNull(),
  updatedAt: timestamp('updated_at', time).notNull().defaultNow(),
});

export const adRewards = pgTable('ad_rewards', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'restrict' }),
  episodeId: text('episode_id')
    .notNull()
    .references(() => episodes.id),
  network: text('network').notNull(),
  adTransactionId: text('ad_transaction_id').notNull().unique(),
  status: text('status').notNull(),
  createdAt: timestamp('created_at', time).notNull().defaultNow(),
});

export const usersRelations = relations(users, ({ one }) => ({
  wallet: one(wallets, { fields: [users.id], references: [wallets.userId] }),
}));
