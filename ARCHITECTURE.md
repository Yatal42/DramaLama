# DramaLama — Architecture and Backend Plan

Companion to [PRD.md](PRD.md). The PRD says _what_ we build. This document says _how_: which services we use, why, how the pieces talk to each other, and in what order we build them.

Each technical section starts with a short **In plain words** summary for readers who are not engineers.

Decided on 2026-11-11: our own TypeScript API on Vercel Functions with Neon Postgres. Content is produced in-house by Daniel and Ella. The app team does not own the production pipeline. Better Auth stays the recommended auth library and is still to confirm (section 13).

## 1. Summary

**In plain words:** the app talks to one API that we own. The API runs on Vercel as small on-demand functions, so there are no servers to manage. All important data, especially coins, purchases, and unlocks, lives in one Postgres database hosted by Neon. The hard specialist problems (video streaming, app store payments, ads, install attribution) are handled by proven services that the leading short-drama apps also use.

| Layer                               | Choice                                                           | Why, in one line                                                                                          |
| ----------------------------------- | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Mobile app                          | Expo (React Native), already built                               | Same family as ReelShort's app, one codebase for iOS and Android                                          |
| API                                 | TypeScript on **Vercel Functions** (Hono framework)              | Decided 2026-11-11. No servers to run, scales automatically, same language as the app                     |
| Database                            | **Postgres on Neon** (via Vercel Marketplace)                    | Decided 2026-11-11. Money needs all-or-nothing transactions, and Postgres does that natively              |
| Database access                     | Drizzle ORM                                                      | Typed queries and migrations in TypeScript                                                                |
| Accounts                            | Better Auth (recommended, to confirm)                           | Silent guest accounts, Apple, Google, email, and account linking                                          |
| Video                               | **Mux**                                                          | HLS with multiple bitrates, CDN, and signed URLs. DRM only if a future distribution partner requires it   |
| Purchases and VIP                   | **RevenueCat**                                                   | Handles App Store and Google Play receipts, renewals, refunds, and restore                                |
| Ads                                 | **AppLovin MAX** mediation (AdMob, Unity, Meta, Pangle)          | MVP. Industry standard in this category. The revenue model relies on ads                                  |
| Attribution and deferred deep links | **AppsFlyer**, plus Meta and TikTok SDKs                         | MVP. Launch uses paid campaigns. The UA owner owns the contract and its cost                              |
| Push                                | expo-notifications + Expo Push Service                           | MVP, basic only: saved-series episodes and continue-watching reminders                                    |
| Analytics, feature flags, A/B tests | PostHog                                                          | MVP. Events, funnels, and remote config in one tool                                                       |
| Search                              | Client-side over the API catalog                                | About 20 series at launch. Server-side Postgres full-text, trigram, and Typesense are Post-MVP            |
| Images (avatars, posters, banners)  | Vercel Blob behind a CDN                                         | Simple uploads from the app and the admin                                                                 |
| Crash and error monitoring          | Sentry                                                           | Crash reports for the app, error tracking for the API                                                     |
| Admin                               | Next.js on Vercel                                                | MVP. Minimal admin so the content team can upload and publish, including AI asset provenance              |
| Scheduled jobs                      | Vercel Cron                                                      | Scheduled releases and continue-watching reminders. License expiry, streak, and mission resets are Post-MVP |

**Post-MVP service:** the companion conversation is `POST /companion/messages` on our API, plus an OpenAI-compatible LLM behind a provider interface (PRD section 6.13). The app is the chat. It keeps the transcript, the short memory, and the saved figure on the device, and sends the recent messages with each reply. The API checks the same session as the rest of the app and does not store the transcript. The model runs only when `COMPANION_LLM_API_KEY`, `COMPANION_LLM_BASE_URL`, and `COMPANION_LLM_MODEL` are set. The key stays on the server. The skin shop is not this service. It is the later skin economy (PRD section 6.12): earned points and real-money cosmetics, owned by אחראית גיימיפיקציה. The chat is never paywalled. Prices and products are not set here.

**Ownership.** A dedicated UA owner runs campaigns, budget, channels, the attribution tool contract and its cost, and defines which in-app events must be sent. Tal owns the SDK integration, deep links, consent screens, and the accuracy of events: no duplicate purchases, the revenue definition (net or gross of store fees, still to be agreed), and refunds reversed. Nir (senior developer) reviews the code before launch. Daniel and Ella own the production pipeline.

## 2. What the competitors use

**In plain words:** we looked inside ReelShort, DramaBox, and ShortMax using public SDK scans (lists of the third-party libraries shipped inside each app). Their choices confirm our direction and changed two parts of the plan: ads and install attribution.

Sources: [Tech Dev Notes (ReelShort)](https://techdevnotes.com/apps/ios/reelshort/1636235979/tech-stack), [AppGoblin (DramaBox)](https://appgoblin.info/apps/com.storymatrix.drama), [AppGoblin (ShortMax)](https://www.appgoblin.info/apps/live.shorttv.apps), and urlscan.io scans from 2026, plus industry write-ups on micro-drama monetization. These scans show which libraries are inside each app, not how their backends work internally.

|                                     | ReelShort                                                           | DramaBox                         | ShortMax                         |
| ----------------------------------- | ------------------------------------------------------------------- | -------------------------------- | -------------------------------- |
| App technology                      | React Native with native Swift parts                                | Not confirmed                    | Not confirmed                    |
| Video                               | Alibaba Cloud storage and player, Cloudflare and AWS CloudFront CDN | Not public                       | Not public                       |
| Attribution                         | AppsFlyer, Meta, TikTok                                             | AppsFlyer                        | AppsFlyer, Adjust                |
| Ads                                 | AppLovin, AdMob, Meta Audience Network, Pangle                      | AppLovin MAX, AdMob, Unity, Meta | AppLovin MAX, AdMob, Unity, Meta |
| Push, remote config, analytics      | Firebase                                                            | Firebase, SensorsData            | Firebase                         |
| Revenue split (AppGoblin estimate)  | Not listed                                                          | 46–66% purchases, 34–54% ads     | 42–65% purchases, 35–58% ads     |

The revenue-split ranges are third-party estimates from AppGoblin. They are not figures those companies reported.

What we learn:

- **React Native is good enough for this category.** The market leader ships its app on it.
- **Ads are a major revenue line in these estimates, so we treat them as part of the product.** AppGoblin's estimates put ads at about a third to more than half of revenue for DramaBox and ShortMax. That is why ad mediation is in the MVP, and why the revenue model relies on ads.
- **Paid acquisition runs on Meta and TikTok.** AppsFlyer and the Meta and TikTok SDKs are what make "open the episode from the ad" (PRD UC-1) work and let us measure which campaigns pay back. Launch uses paid campaigns. The UA owner owns the tool contract and its cost.
- **Firebase is used on the device, not as the money database.** Competitors use it for push, analytics, and remote config. Their coin balances and unlocks live in their own backends.
- **The money backend looks the same everywhere:** a coin ledger with separate paid and bonus balances, an entitlement service, server-side verification of every purchase and every ad reward, protection against duplicate callbacks, refund reversals, and server-side daily caps. All of it runs inside database transactions.
- **They own their video storage and CDN** because video delivery is their largest cost at scale. We start with Mux for speed and keep a path to cheaper delivery (section 10).
- **ReelShort runs web landing pages for its ads** (Next.js). A web checkout from those pages avoids store fees. That checkout is Post-MVP.

What we do differently, following the PRD: we produce our own series in-house with the AI pipeline, and drop-off data decides which series continue. Coins are the episode currency. Taste profile, the companion, episode comments, and the skin economy are Post-MVP. The skin economy includes earned points and real-money cosmetics, and אחראית גיימיפיקציה owns it (PRD section 6.12). The chat is never paywalled.

## 3. Backend options considered

**In plain words:** there are several ways to build the backend. We compared five on what matters most for this app: keeping money safe, speed to build with a small team, cost, and how hard it would be to switch later. On 2026-11-11 we chose option A.

### 3.1 The options

**A. Vercel Functions + Neon Postgres (decided 2026-11-11)**
Our own TypeScript API on Vercel, with a managed Postgres database from Neon. Vercel lists Neon as its built-in Postgres option, so setup is a few clicks and billing is in one place.

- Pros: full control of the money logic, standard SQL with no lock-in, the admin can live on the same platform, and functions scale to zero when idle. The Vercel Hobby plan is non-commercial only, so a commercial app needs Pro (section 10.2).
- Cons: we write auth wiring, the API, and the admin ourselves (with libraries).

**B. Vercel Functions + a document database (MongoDB Atlas)**
The same API, with a non-relational database that stores flexible JSON documents.

- Pros: flexible schema, familiar to many developers.
- Cons: the coin ledger, entitlements, and reports are relational by nature (users, episodes, purchases, unlocks all point at each other). Multi-document transactions exist but are an add-on, not the default way of working. Reports such as "revenue per series" are harder. Per-territory license reports are Post-MVP.

**C. Supabase (Postgres + Auth + Storage + Edge Functions)**
An all-in-one platform built on Postgres.

- Pros: fastest start, auth and admin table editor included, still real Postgres underneath.
- Cons: business logic is split between database policies and edge functions, which is harder to reason about for money flows. Leaving the platform later means rewriting auth and functions.

**D. Firebase (Firestore + Auth + Cloud Functions)**
Google's all-in-one platform with a document database.

- Pros: very fast to prototype, great client SDKs, competitors already use Firebase for push and analytics.
- Cons: Firestore is a poor fit for a ledger and for reporting. Costs grow per read, and a vertical feed reads a lot. Strong lock-in, because data model, security rules, and functions are all Firebase-specific.

**E. Expo API Routes on EAS Hosting**
API endpoints written inside the Expo project itself and deployed with EAS.

- Pros: one project, one deploy tool.
- Cons: young product, fewer integrations, and the admin would still live elsewhere. Better suited to light endpoints than to a full backend with webhooks and scheduled jobs.

### 3.2 Comparison

Scores from 1 (weak) to 5 (strong). The scores are the comparison made before the 2026-11-11 decision. They are not re-scored here.

| Criterion                       | A. Vercel + Neon | B. Vercel + MongoDB | C. Supabase | D. Firebase | E. EAS API Routes |
| ------------------------------- | ---------------- | ------------------- | ----------- | ----------- | ----------------- |
| Money safety (ledger, unlocks)  | 5                | 3                   | 5           | 2           | 4                 |
| Speed to first version          | 4                | 4                   | 5           | 5           | 3                 |
| Cost at MVP                     | 5                | 4                   | 5           | 5           | 4                 |
| Cost at scale                   | 4                | 3                   | 4           | 2           | 3                 |
| Reporting and analytics queries | 5                | 3                   | 5           | 2           | 4                 |
| Freedom to switch later         | 5                | 4                   | 3           | 1           | 3                 |
| Fit for the admin               | 5                | 4                   | 4           | 3           | 2                 |
| Maturity and integrations       | 5                | 5                   | 4           | 5           | 2                 |

**Decided on 2026-11-11: option A.** Supabase (C) stays the recorded alternative if we ever reopen the choice. In both cases the database is Postgres, so the data model in section 6 stays the same. Better Auth is the recommended auth library on option A and is still to confirm (section 13).

## 4. Why a relational database (Postgres)

**In plain words:** most of the important things in this app are money. When a viewer unlocks an episode, two things must happen together: coins are deducted and the episode is unlocked. If only one happens, the viewer either loses coins or gets content for free. A relational database like Postgres guarantees "both or neither" by design. This is called a transaction.

Concerns about Postgres, answered:

- **"I don't want to run a database server."** We don't. Neon is fully managed: no servers, automatic backups, and it pauses when idle so it costs nothing at night in development.
- **"Isn't it old or complicated?"** It is the most widely used open-source database and the default choice of Vercel, Supabase, and most startups. Because it is standard, any developer can work on it and we can move to another host without rewriting.
- **"Is it fast enough for a video app?"** The database does not serve video. Video comes from the Mux CDN. The database answers small questions (what is on Home, is this episode unlocked), and frequently read data like the catalog is cached.
- **"What about flexible data?"** Postgres also stores JSON. We use it for flexible fields such as raw attribution payloads. Taste quiz answers and companion metadata are Post-MVP uses of the same approach.

Concrete guarantees we rely on:

- Unlocking with coins, granting VIP, and crediting an ad reward each run in one transaction.
- A unique "idempotency key" on every ledger entry, so a payment or ad callback that arrives twice is only counted once.
- Row locking on the wallet during a spend, so two quick taps cannot spend the same coins twice.
- Foreign keys, so an unlock can never point at an episode that does not exist.

## 5. System overview

**In plain words:** the app never decides on its own whether a viewer may watch a locked episode or how many coins they have. It always asks the API. Stores, ad networks, and video services report back to the API directly, so the result cannot be faked from the phone.

```mermaid
flowchart LR
    app[ExpoApp] --> api[VercelFunctionsAPI]
    admin[NextjsAdmin] --> api
    api --> db[(NeonPostgres)]
    api --> mux[MuxVideo]
    app -->|"HLS playback"| mux
    app --> rc[RevenueCat]
    rc -->|webhooks| api
    app --> ads[AppLovinMAX]
    ads -->|"reward callback"| api
    app --> af[AppsFlyer]
    af -->|"install postback"| api
    api --> push[ExpoPush]
    app --> ph[PostHog]
    api --> ph
    cron[VercelCron] --> api
```

The companion conversation is Post-MVP. The reply route is `POST /companion/messages`: the app posts recent messages and a short memory, and the API calls the LLM when the server key is set (section 15). The transcript stays on the device. Skin ownership, points, and cosmetic purchases are not in the foundation ledger. They are the later economy (PRD section 6.12).

### 5.1 Components

| Component    | Responsibility                                                                                                                                                          |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mobile app   | UI, playback, local cache of catalog and progress, client-side search, sends events. The companion chat and saved figure are prototype UI and are Post-MVP. Never trusted for coins or entitlements when the API URL is set. |
| API          | Catalog, feed, accounts, progress sync, coin wallet, unlocks, ad rewards, attribution, basic push, webhooks. Comments, personalization, the companion, and the skin economy (points, skins, cosmetic purchases) are Post-MVP. |
| Database     | Source of truth for everything except video files and analytics events.                                                                                                 |
| Mux          | Stores source videos, transcodes to HLS renditions, makes thumbnails, serves through its CDN with signed URLs.                                                          |
| RevenueCat   | Talks to App Store and Google Play, validates receipts, tracks renewals and refunds, notifies the API.                                                                  |
| AppLovin MAX | MVP. Picks the best-paying rewarded ad across networks and calls the API when a viewer finishes an ad.                                                                  |
| AppsFlyer    | MVP. Tells the app which ad led to the install, so the app can open that episode (deferred deep link). Contract and cost sit with the UA owner.                         |
| Expo Push    | MVP, basic push. Delivers notifications to iOS and Android from one API.                                                                                                |
| PostHog      | MVP. Product analytics, funnels, retention, feature flags, and A/B tests.                                                                                               |
| Admin        | MVP. Series, episodes, pricing, asset provenance, home rows, collections, upload. Roles: admin, content editor, read-only. Licenses, missions, moderation, and push campaigns are Post-MVP. |

### 5.2 Repository layout

The app stays at the repo root. New folders are added next to it:

```
/                 Expo app (existing: app/, components/, context/, lib/, data/)
/server           API: Hono routes, Drizzle schema, migrations, seed, webhooks, cron
/admin            Next.js admin (phase M2)
```

Shared request and response types live in `/server` and are imported by the app and the admin, so all three agree on the shape of the data.

## 6. Data model

**In plain words:** these are the tables in the database and what each one holds. The most important group is "money": every coin that moves is written down as a line in a ledger, like a bank statement, and the balance is the sum of those lines. Coins unlock episodes. Points and skins are not in this ledger yet (section 15).

### 6.1 Accounts

| Table             | Key fields                                                                                                                                                                                                 |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `users`           | id, customer_id (short, human readable), display_name, email, avatar_url, is_guest, country, time_zone, age_confirmed, mature_filter, auto_unlock, notifications_enabled, created_at, deleted_at         |
| `admin_users`     | id, email, role (admin, content_editor, read_only)                                                                                                                                                         |
| `auth_identities` | user_id, provider (anonymous, apple, google, email), provider_user_id                                                                                                                                      |
| `devices`         | id, user_id, platform, app_version, push_token, att_status, last_seen_at                                                                                                                                   |
| `attributions`    | user_id, source (organic, paid), media_source, campaign, target_series_id, target_episode_id, raw                                                                                                          |

`notifications_enabled` is the settings off switch for basic push. `personalization_opt_out` and the moderator role are Post-MVP (section 15).

### 6.2 Catalog

| Table                              | Key fields                                                                                                                                                                                                                           |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `series`                           | id, slug, title, tagline, synopsis, poster_url, banner_url, genre_id, badge (hot, new, exclusive), rating, content_rating, free_episode_count, coin_price, view_count, credits, status (draft, scheduled, live, retired), release_at |
| `seasons`                          | id, series_id, number, title (optional per PRD)                                                                                                                                                                                      |
| `episodes`                         | id, series_id, season_id, number, title, duration_sec, mux_asset_id, mux_playback_id, subtitle_tracks (language list, files stored as Mux text tracks), coin_price_override, release_at                                              |
| `asset_provenance`                 | episode_id, tool, model_version, plan_or_terms, generated_at, notes                                                                                                                                                                  |
| `genres`, `tags`, `series_tags`    | genre and trope lists, and the many-to-many link to series                                                                                                                                                                           |
| `collections`, `collection_series` | editorial or rule-based collections, rule (JSON), schedule                                                                                                                                                                           |
| `home_rows`                        | position, type (hero, trending, new, genre, collection), ref_id, active window                                                                                                                                                       |
| `popular_searches`                 | term, position                                                                                                                                                                                                                       |

`asset_provenance` records which tool and model version made the asset, under which plan or terms, and when. The row above is the episode example from the 2026-11-11 decision. Posters and banners are generated assets too. Whether they use this table with a different key is TBD (section 13).

License tables, territory columns, and the `recommended` home-row type are Post-MVP (section 15).

### 6.3 Viewing

| Table            | Key fields                                                          |
| ---------------- | ------------------------------------------------------------------- |
| `watch_progress` | user_id, series_id, episode_id, position_sec, completed, updated_at |
| `saves`, `likes` | user_id, series_id or episode_id, created_at                        |

Comment and moderation tables are Post-MVP (section 15).

### 6.4 Money

The ledger in the foundation holds coins. `coins_paid` and `coins_bonus` pay for episodes. Points, check-ins, and owned skins are Post-MVP (section 15, PRD section 6.12). Real-money cosmetics are part of that later economy. No product ids are set here.

| Table            | Key fields                                                                                                                                                                                                                                          |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `wallets`        | user_id, paid_coins, bonus_coins (cached balances, always equal to the sum of the ledger). A points balance is Post-MVP.                                                                                                                            |
| `ledger_entries` | id, user_id, currency (coins_paid, coins_bonus), amount (positive or negative), reason (purchase, unlock, welcome, ad, refund, admin), ref_type, ref_id, idempotency_key (unique), reverses_entry_id, created_at. Point reasons are Post-MVP.     |
| `entitlements`   | user_id, episode_id, source (coins, vip, free, admin), ledger_entry_id, created_at. Unique on (user_id, episode_id). A rewarded ad does not insert a row.                                                                                         |
| `purchases`      | id, user_id, store, product_id, store_transaction_id (unique), type (coin_pack, subscription), status, amount, currency, raw. Cosmetic products are Post-MVP.                                                                                       |
| `subscriptions`  | user_id, product_id, status, period_end, will_renew, store                                                                                                                                                                                          |
| `ad_rewards`     | id, user_id, episode_id, network, ad_transaction_id (unique), status, created_at                                                                                                                                                                    |
| `products`       | id, store_product_id, type, coins, bonus_coins, first_purchase_bonus. Store products grant coins or VIP.                                                                                                                                            |

Rules:

- An unlock spends paid coins first, then bonus coins. A refund reverses the original purchase lines.
- Balances are only changed by writing ledger entries, never edited directly.
- VIP is checked from `subscriptions` at request time and does not create per-episode entitlements.
- Ledger reasons in use: purchase, unlock, welcome, ad, refund, admin. `welcome` is the 50-coin grant. `ad` adds bonus coins and does not unlock an episode.
- Purchase types in use: `coin_pack` and `subscription`.

The client may cache the coin balance so the screen can render before the next response. When `EXPO_PUBLIC_API_URL` is unset, that cache is the demo and the device is the only store. When it is set, the ledger is the source of truth. The saved companion figure may be cached on the device. It is not a skin inventory. Taste profiles and push campaigns stay Post-MVP (section 15).

## 7. API

**In plain words:** these are the "doors" into the backend that the app and the admin knock on. Each one does one job and checks who is asking.

All endpoints are JSON over HTTPS. The app sends a session token in the `Authorization` header. Webhooks are verified by signature. Admin endpoints require an admin role.

| Area         | Endpoints                                                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Auth         | `POST /auth/guest`, `POST /auth/link` (Apple, Google, email), `POST /auth/sign-out`, `DELETE /me`                                                                  |
| Catalog      | `GET /home`, `GET /feed?cursor=`, `GET /series/:id`, `GET /series/:id/episodes`, `GET /categories`, `GET /categories/:id?sort=`, `GET /search/popular`         |
| Playback     | `GET /episodes/:id/playback` (returns a signed HLS URL, or a locked state with prices)                                                                             |
| Library sync | `GET /me/progress`, `PUT /me/progress`, `GET /me/saves`, `PUT /me/saves/:seriesId`, `PUT /me/likes/:id`                                                            |
| Profile      | `GET /me`, `PATCH /me`, `POST /me/avatar` (upload URL), `GET /me/wallet`, `GET /me/transactions?cursor=`                                                           |
| Unlock       | `POST /episodes/:id/unlock` with `{ method: "coins" }` and an idempotency key. `POST /ads/reward-ticket` grants bonus coins and does not unlock the episode.                      |
| Store        | `GET /store/products`, `POST /store/restore`                                                                                                                       |
| Webhooks     | `POST /webhooks/revenuecat`, `POST /webhooks/applovin-reward`, `POST /webhooks/appsflyer`, `POST /webhooks/mux`                                                     |
| Push         | `PUT /me/push-token`, `PATCH /me/notification-settings`                                                                                                            |
| Admin        | CRUD for series, episodes, asset provenance, collections, home rows, products, popular searches; upload URLs for Mux                                               |
| Cron         | `/cron/releases` (every 5 minutes), `/cron/reminders` (hourly, continue-watching reminders)                                                                        |

Search of titles and tags runs on the device (PRD section 6.7). `GET /search` is Post-MVP. `GET /search/popular` stays, because the empty state is a short list the admin edits, not a search engine.

**Performance.** Measure the cold-start and database latency of `GET /episodes/:id/playback` early, in M0. This endpoint sits on the path of the PRD target that the first frame plays within 2 seconds at p75. The database does not serve the video bytes, but the app cannot start playback until this response returns a signed URL or a locked state.

Welcome coins (`POST /me/welcome-coins`) are an open decision and have no committed endpoint until that is decided (section 13). Comments, personalization, companion escalation, the skin economy (check-in, missions, skins, cosmetic purchases), `POST /webhooks/support`, `/cron/licenses`, and `/cron/push-campaigns` are Post-MVP (section 15). `POST /companion/messages` is on the API and is still Post-MVP.

## 8. Key flows

### 8.1 First open (PRD UC-1)

```mermaid
sequenceDiagram
    participant App
    participant AF as AppsFlyer
    participant API
    participant DB
    App->>API: POST /auth/guest (device id)
    API->>DB: create user, wallet, device
    API-->>App: session token, customer id
    App->>AF: start SDK, wait for deferred deep link
    alt came from an ad
        AF-->>App: target series and episode
        App->>API: GET /episodes/:id/playback
        API-->>App: signed URL or locked state
    else organic
        App->>API: GET /feed
    end
    AF->>API: install postback (campaign, source)
    API->>DB: save attribution
```

The app waits a short time for AppsFlyer so a paid install can open the promoted episode. The server stores the attribution postback. Welcome coins for organic installs are an open decision (section 13). This flow does not grant them until that decision is made. If they are accepted, the grant is a ledger entry applied only once per user and once per device, and only when the server has no paid attribution.

### 8.2 Unlock with coins (PRD UC-2)

```mermaid
sequenceDiagram
    participant App
    participant API
    participant DB
    App->>API: POST /episodes/:id/unlock (coins, idempotency key)
    API->>DB: BEGIN, lock wallet row
    API->>DB: check entitlement, price, balance
    alt enough coins
        API->>DB: ledger entries (bonus first, then paid)
        API->>DB: insert entitlement, update wallet
        API->>DB: COMMIT
        API-->>App: unlocked, new balance, signed URL
    else not enough
        API->>DB: ROLLBACK
        API-->>App: insufficient coins, store products
    end
```

Auto-unlock uses the same endpoint, called by the app when auto-advance reaches a locked episode and the setting is on.

### 8.3 Purchase (coins or VIP)

```mermaid
sequenceDiagram
    participant App
    participant Store as AppStoreOrGooglePlay
    participant RC as RevenueCat
    participant API
    participant DB
    App->>RC: purchase product (app user id = our user id)
    RC->>Store: start purchase
    Store-->>RC: receipt
    RC-->>App: success
    RC->>API: webhook (signed)
    API->>DB: insert purchase (unique transaction id)
    API->>DB: ledger entry or subscription update
    App->>API: GET /me/wallet (refresh)
```

The coin balance or VIP status updates only after the webhook arrives (PRD section 6.3). The app shows "processing" for a few seconds and polls the wallet. Refunds and cancellations arrive through the same webhook and write reversing entries. Duplicate store transactions are ignored. The revenue definition sent with attribution events (net or gross of store fees) is still to be agreed with the UA owner (section 13).

**Post-MVP:** cosmetic purchases, whether with earned points or real money, are PRD section 6.12. אחראית גיימיפיקציה owns them. This flow is not their design, and no product ids are set here. The chat is never paywalled.

### 8.4 Rewarded ad

```mermaid
sequenceDiagram
    participant App
    participant API
    participant MAX as AppLovinMAX
    participant DB
    App->>API: POST /ads/reward-ticket (episode id, idempotency key, local date)
    API->>DB: if under the daily cap, insert a bonus-coin ledger entry
    API-->>App: coins granted, episode still locked
    App->>MAX: show rewarded ad
    MAX->>API: reward callback (signed)
    API->>DB: same bonus-coin grant, no entitlement
```

A completed rewarded ad adds bonus coins. It does not unlock the episode. The viewer spends coins, or uses VIP, and only then does `GET /episodes/:id/playback` return a signed URL. The server counts grants for the local day and stops at the cap in `lib/rewards.ts`. The same idempotency key does not grant twice. AppLovin MAX is the planned callback. The route `POST /webhooks/applovin-reward` is not connected, and the app uses the 25-second placeholder until it is.

### 8.5 Publish a series (PRD flow 5)

```mermaid
flowchart LR
    editor[ContentEditor] --> adminApp[Admin]
    adminApp -->|"direct upload URL"| muxUpload[Mux]
    muxUpload -->|"asset ready webhook"| apiNode[API]
    apiNode --> dbNode[(Database)]
    cronNode[Cron] -->|"release_at reached"| apiNode
    apiNode -->|"status live, push to savers"| pushNode[ExpoPush]
```

When the episode asset is registered, the admin writes an `asset_provenance` row (tool, model version, plan or terms, generated at, notes). Push to savers is the basic "new episode of a saved series" notification (PRD section 6.6).

## 9. Security, privacy, and compliance

- **The server grants everything.** Coins, entitlements, and VIP are decided on the server when the API URL is set. The app only displays results. A rewarded ad grants bonus coins up to the daily cap and does not write an entitlement. There is no points balance. Skin ownership is not in this version (section 15).
- **Signed video URLs.** Locked episodes get a short-lived signed Mux playback URL only after the entitlement check. DRM (FairPlay and Widevine) only if a future distribution partner requires it.
- **Webhooks are verified** by signature or shared secret before anything is written.
- **Idempotency** on every money-moving request and webhook, so a purchase is never counted twice.
- **Rate limits** on auth, unlock, and companion replies, to stop scripts and abuse.
- **Rewarded ads are capped per local day.** The cap and the coins per ad are in `lib/rewards.ts`. The server counts ledger entries whose reason is `ad` and refuses another grant until the next local day. The grant does not unlock the episode.
- **Account deletion** (`DELETE /me`) removes personal data and keeps anonymized financial records as the law requires.
- **Consent:** App Tracking Transparency on iOS before AppsFlyer or ad tracking identifiers are used, a consent screen (Google UMP) for GDPR regions, and an age gate (PRD section 11).
- **Secrets** live in Vercel environment variables, separate for development, preview, and production.
- **Refunds** write reversing ledger entries. Attribution revenue follows the same reversal once the net-or-gross definition is agreed.

**Post-MVP** (kept so the rules are not lost):

- Rate limits on comments.
- Server-side proof of mission progress, once missions exist. Check-in and missions are Post-MVP (PRD section 6.12), not a row that already ships.
- A personalization opt-out stored on the user.
- Companion access limited to one user per call, read-only except for restore and escalate, and never making purchases.

## 10. Environments and cost

### 10.1 Environments

| Environment | API                                  | Database                | App                                             |
| ----------- | ------------------------------------ | ----------------------- | ----------------------------------------------- |
| Local       | `vercel dev` or Hono dev server      | Neon development branch | Expo dev build pointing at local or preview API |
| Preview     | Vercel preview deployment per branch | Neon branch per preview | EAS development build                           |
| Production  | Vercel production                    | Neon main branch        | Store builds, OTA updates with EAS Update       |

Neon branches are instant copies of the database, so every preview can test migrations against real-looking data without touching production.

Note: RevenueCat, AppLovin MAX, and AppsFlyer include native code, so they need an Expo development build. They do not run in Expo Go.

### 10.2 Cost

**In plain words:** prices live in the cost model sheet. That sheet is the only place we keep cost numbers. This section records a few facts checked on 2026-11-11, and one disagreement about viewing time that is not settled. Video delivery is still the cost that grows with watching, because every minute watched is data sent over the network.

Do not add a second price table here. If a number is not in the cost model sheet, or not in the facts below, it is TBD.

Facts checked on 2026-11-11:

- The Vercel Hobby plan is non-commercial only. We need Pro at $20 per developer seat per month. Pro includes $20 of usage credit, with uncapped pay-as-you-go above that credit. Turn spend management on from day one.
- Mux delivery is about $0.001 per minute at 1080p and $0.0008 per minute at 720p.
- AppsFlyer cost belongs to the UA budget, not to infrastructure. The UA owner owns that contract (section 1).

**Open: viewing minutes per viewer per month.** This document has assumed 160 minutes (10 sessions × 8 episodes × 2 minutes). The cost model assumes 40 / 80 / 150. Neither is chosen (section 13). Do not multiply either assumption into a monthly bill in this document.

When video cost becomes significant, the path is:

1. Negotiate volume pricing with Mux and cap resolution at 720p for vertical phone video.
2. Move delivery to Cloudflare Stream, or to our own HLS files on Cloudflare R2 (no egress fees) or S3 with a CDN.

Because episodes reference playback IDs through our API, this switch does not require an app update. Any dollar estimate for that switch is TBD until the viewing-minutes assumption is chosen and checked against the cost model sheet.

## 11. App changes

**In plain words:** the screens stay as they are. What changes is where their data comes from: from the API instead of the file bundled inside the app.

- **API client** in `lib/api.ts`, base URL from `EXPO_PUBLIC_API_URL`, session token stored securely on the device.
- **Data fetching and caching** with TanStack Query, so screens show cached data instantly and refresh in the background. This keeps the "first frame in 2 seconds" goal from the PRD. Measure `GET /episodes/:id/playback` cold-start and database latency early (section 7), because that call is on the path to the first frame.
- `data/catalog.ts` becomes the seed for the database and is no longer imported by screens.
- `context/Playback.tsx` keeps a local copy for instant resume and offline use, and syncs progress, saves, and likes with the API.
- `context/Wallet.tsx` shows the coin balance from `GET /me/wallet` when the API URL is set, and every coin change goes through the API. With no API URL, the device cache is the demo. Points are Post-MVP.
- The saved companion figure may be cached on the device. It is not a skin inventory. Buys of cosmetics are Post-MVP (section 15).
- **Playback** asks `GET /episodes/:id/playback` for each episode, and the player prefetches the next one.
- **Search** stays on the device over the catalog returned by the API.
- **Native SDKs in the MVP phases:** RevenueCat and AppLovin MAX in M1; AppsFlyer, the Meta and TikTok SDKs, and expo-notifications in M2; PostHog from M0. Each is added with `npx expo install` and its Expo config plugin. Sentry is in M0, in the app and the API.

## 12. Phasing

MVP phases, then Post-MVP. This matches PRD section 13. Months are cumulative from the start, optimistic / expected / pessimistic, at a pre-funding pace of 8 hours per week. The estimate is Tal's, from 2026-11-11.

**To re-estimate.** This estimate was made before rewarded ads, attribution, and push were added to the MVP. Production pace is the main dependency for launch. M2 includes waiting for series from Daniel and Ella.

Where the new MVP work sits inside the old phase names: consent, the age gate, and AppLovin sit in M1, because the paywall offers an ad and ads need consent before they can run. AppsFlyer and basic push sit in M2, and they reuse the consent screens from M1. The paywall unlocks with coins or VIP. The ad adds bonus coins. The month numbers were not rebuilt around it.

| Phase           | Cumulative months (optimistic / expected / pessimistic) | Backend and infrastructure work                                                                                                                                                                                                                                                                 |
| --------------- | ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| M0 — foundation | 1 / 1.5 / 2                                             | Vercel project, Neon database, Drizzle schema and migrations, seed from `data/catalog.ts`, guest auth, catalog, feed, series, categories, progress, saves, likes. App switched to the API. Client-side search over that catalog. Mux signed playback URLs. Measure cold-start and database latency of `GET /episodes/:id/playback`. Sentry in the app and the API. PostHog for product events. |
| M1 — payments   | 1.5 / 2 / 3                                             | Wallet and coin ledger, entitlements, unlock endpoint, RevenueCat products and webhooks, VIP, restore, wallet and transaction history, Sign in with Apple and Google, account linking, account deletion. AppLovin MAX rewarded ads with server reward verification. Consent (ATT, GDPR/UMP) and the age gate. |
| M2 — operations | 3 / 4 / 6                                               | Minimal Next.js admin with roles, Mux upload pipeline, asset provenance, scheduling and release cron, home rows and collections, basic push (new episode of a saved series, continue-watching reminders, opt-in after the first finished episode, off switch). AppsFlyer plus Meta and TikTok SDKs, deferred deep links, install postback. Includes waiting for content from production. |
| Launch          | 6 / 8 / 10                                              | Launch-ready. Nir (senior developer) reviews the code before launch. Production hardening, load test of feed and unlock, monitoring and alerts. English-first, with no content territory gating in the code. Soft launch in 1–2 English-speaking countries, then expand (the original PRD default). Open: the UA owner and Daniel decide. A soft launch is a go-to-market choice set through App Store and Google Play country availability; it needs no territory code and is not related to licensing. Catalog of about 20 series (Daniel's estimate from 2026-11-10, could be fewer). The first-10-episodes proposal is open (section 13). |

**Post-MVP** (not in the phases above):

- Episode comments, profanity filter, moderation queue, moderator role.
- The skin economy (PRD section 6.12): points, check-in, missions, catalog, ownership, equipping, and real-money cosmetics. Owned by אחראית גיימיפיקציה. The chat is never paywalled. Prices and products are not set here.
- Taste quiz, taste profile, personalized Home, and a search taste boost.
- Server-side search (Postgres full-text and trigram), then Typesense if we outgrow it.
- Licenses, license territories, territory checks on catalog and playback, `/cron/licenses`.
- Admin marketing push campaigns and `/cron/push-campaigns`.
- Companion conversation and the saved figure: chat, memory, the figure, and the LLM provider. The shop does not gate this. Skin spending is the economy above, not this item.
- Web checkout from ad landing pages.
- Optional later: move video delivery off Mux to our own CDN (section 10.2).

Welcome coins are open. They are not assigned to a phase.

## 13. Open decisions

| Decision                              | Options                                                                                          | Status                                                                                                      |
| ------------------------------------- | ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| Backend platform                      | Vercel + Neon, or Supabase                                                                       | Decided on 2026-11-11: Vercel Functions + Neon Postgres                                                     |
| Auth library                          | Better Auth, Clerk, or Supabase Auth                                                             | Better Auth, to confirm (no per-user fees, works with our own database)                                    |
| Welcome coins for organic installs    | Grant on first open, or grant none                                                               | Open, not decided                                                                                           |
| Target audience and genre fit         | PRD target is romance, revenge, CEO, and werewolf tropes. The first series, Wake Protocol, is sci-fi | Open, not decided                                                                                       |
| Viewing minutes per viewer per month  | 160 (this doc: 10 sessions × 8 episodes × 2 minutes), or 40 / 80 / 150 (the cost model)          | Open, not decided. Do not pick one                                                                         |
| Episodes published at launch          | The series as produced, or the first 10 episodes of each series, continuing only series that perform | Proposal from 2026-11-11, not decided. Series count at launch is about 20 (Daniel, 2026-11-10), and could be fewer |
| Timeline                              | Keep the 2026-11-11 month ranges, or re-estimate                                                 | To re-estimate. The ranges were made before ads, attribution, and push were added to the MVP                |
| Soft launch                           | 1–2 English-speaking countries first, or all markets at once                                     | Open. Default from the original PRD: soft launch in 1–2 countries. The UA owner and Daniel decide          |
| Revenue definition for attribution    | Net of store fees, or gross                                                                      | To be agreed with the UA owner. Not chosen                                                                  |
| DRM                                   | Signed URLs, or full DRM                                                                         | Signed, expiring URLs. DRM only if a future distribution partner requires it                                |
| Analytics                             | PostHog only, or PostHog plus Firebase Analytics                                                 | PostHog only. Add Firebase only if an ad partner requires it                                                |
| Second attribution provider           | AppsFlyer only, or also Adjust                                                                   | AppsFlyer only. The UA owner owns the contract and its cost                                                 |
| Provenance for posters and banners    | Same table as episodes, or a separate asset key                                                  | TBD. The decided example row is per episode (section 6.2)                                                   |
| Companion LLM                         | OpenAI-compatible chat completions behind `POST /companion/messages`. Key, base URL, and model are server env only. | Post-MVP. The app calls this route when `EXPO_PUBLIC_API_URL` is set. A missing key returns 503 and does not call out. A failed call uses the local fallback for that turn. |

## 14. Dependencies and prerequisites

**In plain words:** some things have to exist before the app can take money, show ads, or publish a privacy policy. They are company setup, not coding tasks. The other dependency is how fast Daniel and Ella can produce series. The app cannot launch a catalog ahead of that pace.

These are prerequisites outside the code. They are not engineering tasks.

- Company registration.
- A bank account.
- A D-U-N-S number.
- Apple and Google developer accounts in the company's name.
- Paid-apps agreements, with bank and tax details. These block payments until they are in place.
- A company domain and a basic website. The privacy policy needs a home, and so does `app-ads.txt`, which AppLovin strongly recommends.
- Ad networks usually approve only live apps, so ad revenue can only be measured after launch.
- Production pace. Daniel and Ella own the AI production pipeline, not the app team. Their pace is the main dependency for launch (section 12). M2 includes waiting for that content.

AppsFlyer is a UA cost, not an infrastructure cost (section 10.2). The UA owner owns that contract.

## 15. Post-MVP

**In plain words:** this is the work we removed from the first release on 2026-11-11, including the skin economy. The designs below stay here so we can build them later without starting from scratch. None of this section is in M0, M1, M2, or Launch. Prices, products, and the earn rules for cosmetics are not set here. אחראית גיימיפיקציה owns that economy (PRD section 6.12). The chat is never paywalled.

### 15.1 Data model

Add to `users` when personalization ships: `personalization_opt_out`.

Add the `moderator` role on `admin_users` when comments ship.

| Table                              | Key fields                                                                                                                                  |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `licenses`                         | series_id, licensor, starts_at, ends_at, allows_ads, allows_paid_unlocks, revenue_share_notes                                               |
| `license_territories`              | license_id, country_code                                                                                                                    |
| `comments`                         | id, episode_id, user_id, parent_id (one reply level), text, like_count, status (visible, hidden, deleted)                                   |
| `comment_likes`, `comment_reports` | user_id, comment_id, reason                                                                                                                 |
| `user_blocks`                      | user_id, blocked_user_id (the viewer no longer sees that user's comments)                                                                   |
| `user_moderation`                  | user_id, state (muted, banned), until                                                                                                       |
| `missions`                         | id, title, goal_type, goal_count, period, reward, active window. The goals are not set here. |
| `mission_progress`                 | user_id, mission_id, period_key, progress, completed_at                                                                                     |
| `checkins`                         | user_id, local_date, streak. Unique on (user_id, local_date). The reward is not set here.                                                    |
| `owned_skins`                      | user_id, skin_id, equipped, created_at. Catalog and prices are not set here. Real-money cosmetics use the store when she defines them.       |
| `taste_profiles`                   | user_id, quiz_answers (JSON), genre_weights (JSON), tag_weights (JSON), updated_at                                                          |
| `push_campaigns`                   | id, segment, title, body, deep_link, scheduled_at, sent_at                                                                                  |
| `support_escalations`              | id, user_id, platform_conversation_id, status                                                                                               |

Also later:

- Territory columns on `collections` and `home_rows`, and a territory check on every catalog and playback request. The viewer's country comes from Vercel's request geo header, falling back to the stored account country, and is checked against the series license territories and window.
- Home row type `recommended`.
- `daily_caps` for comment, like, and share grants, and for a rewarded-ad cap if the UA owner sets one. Point grants, if the skin economy uses them, are not designed here. There is no committed points product.

### 15.2 API

| Area            | Endpoints                                                                                                                                                          |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Search          | `GET /search?q=&tags=&genre=` (Postgres full-text and trigram; Typesense if we outgrow it)                                                                         |
| Comments        | `GET /episodes/:id/comments?sort=`, `POST /episodes/:id/comments`, `POST /comments/:id/like`, `POST /comments/:id/report`, `POST /users/:id/block`                 |
| Gamification    | Check-in, mission claims, and skin catalog, ownership, and purchase. Endpoints are hers to define (PRD section 6.12). Not in the foundation API. |
| Personalization | `GET /quiz`, `PUT /me/taste`, `DELETE /me/taste`                                                                                                                   |
| Companion       | `POST /companion/messages` (same session as `/me`; recent messages and a short memory in; `{ text, seriesIds? }` out; series ids are real catalog ids). `COMPANION_LLM_API_KEY`, `COMPANION_LLM_BASE_URL`, and `COMPANION_LLM_MODEL` are server env. No key means 503 and no outbound call. The transcript stays on the device. `POST /companion/escalate` only when a practical problem is handed to a human. |
| Webhooks        | `POST /webhooks/support` (human agent replied, triggers a push)                                                                                                    |
| Admin           | CRUD for licenses, missions, and push campaigns; moderation queue                                                                                                  |
| Cron            | `/cron/licenses` (hourly), `/cron/push-campaigns` (every 5 minutes)                                                                                                |

`POST /me/welcome-coins` is not in this table. Welcome coins are open (section 13), not Post-MVP.

### 15.3 Companion in the system

The app posts the recent messages and a short memory to `POST /companion/messages` with the same session as the rest of the API. The API does not store them. There is no companion table. It calls the LLM provider when `COMPANION_LLM_API_KEY`, `COMPANION_LLM_BASE_URL`, and `COMPANION_LLM_MODEL` are set, and returns `{ text, seriesIds? }`. The base URL is an OpenAI-compatible origin; the server appends `/chat/completions`. The key stays on the server. With no `EXPO_PUBLIC_API_URL`, or when that call fails, the app uses the local fallback for that turn. `EXPO_PUBLIC_COMPANION_URL` overrides the route, and `EXPO_PUBLIC_COMPANION_TOKEN` is an optional bearer for that override only. The MVP diagram in section 5 does not include it. Suggesting a series or handing a problem to a human are things the friend may do, not the reason the service exists. Owned skins and cosmetic purchases are section 15.1, not this service. The chat is never paywalled. `POST /companion/escalate` is not built.
