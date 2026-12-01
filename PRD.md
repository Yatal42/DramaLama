# DramaLama — Product Requirements Document

## 1. Summary

DramaLama is a mobile app for vertical, short-episode drama series (1–3 minutes per episode, 20–100 episodes per series). Viewers swipe through episodes full-screen, the first episodes of every series are free, and the rest unlock with coins, a VIP subscription, or rewarded ads. Watching is the content. The companion is her closest friend: she talks to the figure she shaped. That friendship is later (section 6.13), and it is not sold. Skins are a later economy (section 6.12). Coins stay the currency that opens a locked episode.

Launch market is international, English-first. We produce our own vertical micro-dramas in-house with an AI production pipeline (reference-based video models such as Kling, Veo 3.1, and Seedance 2.0). The production pipeline is owned by Daniel and Ella, not by the app team. The launch catalog is about 20 series (Daniel's estimate from the team meeting on 2026-11-10, and it could be fewer).

## 2. Background and problem

### The problem

- Viewers want emotionally gripping stories that fit into a few spare minutes: a commute, a break, or before sleep. Traditional streaming is built for 45-minute episodes on a TV, not for one-handed viewing on a phone.
- Existing short-drama apps solve the format, but most of them feel the same: aggressive paywalls, generic discovery that ignores what the viewer likes, and little reason to come back once a series ends.
- Support in these apps is usually an email form, so payment and unlock problems turn into churn and bad reviews.

### The opportunity

- Vertical short drama is a fast-growing category, led by apps from China-based studios expanding to English-speaking markets. The format has proven that viewers will pay per episode for cliffhanger-driven stories.
- We produce episodes in-house, quickly and at low cost, with the AI pipeline. Drop-off data then decides which series continue: series that hold viewers get more episodes, and series that do not, stop. That production speed and that data loop are the advantage.

### Competitors

| App | What it does well | Gap we target |
| --- | --- | --- |
| ReelShort | Strong original catalog and brand, effective paywall placement | Little personalization or reason to stay after a series ends |
| DramaBox | Large catalog, frequent new releases | Generic discovery, coin-heavy monetization |
| ShortMax and similar apps | Fast-follower catalogs and aggressive promotions | Similar experience across apps, weak community and support |

The personalization, community, companion, and skin-economy gaps above stay Post-MVP. The advantage at launch is in-house AI production and the drop-off data loop.

### How DramaLama is different

- **In-house AI production:** our own vertical micro-dramas, made quickly and at low cost, without a licensed catalog.
- **A data loop:** drop-off data decides which series continue.

**Post-MVP** (kept from the earlier product direction):

- **Personalized discovery:** a taste profile drives Home, search, and recommendations from the first session.
- **One companion, her closest friend:** she talks to the figure she shaped. She can vent, ask for advice, and consult. Suggesting a series, or answering a support question, is something that friend can do. It is not the product. The chat is never sold (section 6.13).
- **A skin economy:** cosmetic looks for that companion, owned by אחראית גיימיפיקציה. Points are earned by playing, and looks can also be bought with real money. Catalog, prices, and the shop are hers (section 6.12). The chat is never paywalled.
- **Community around episodes:** comments on every episode turn cliffhangers into conversations.

## 3. Goals and non-goals

### Goals (MVP)

- Make the first episode start within 2 seconds of opening a series or the For You feed.
- Keep viewers watching through a series with auto-advance, cliffhanger paywalls, and resume-anywhere.
- Monetize access through a hybrid model (coins, VIP, and rewarded ads) without blocking discovery. The revenue model relies on ads. Coins unlock episodes.
- Give the content team a self-serve admin to upload and publish in-house series, including provenance for each AI-generated asset, without engineering help.
- Sync watch progress, saves, likes, and the wallet across devices.
- Attribute installs and open the episode a paid campaign promoted (deferred deep links). Launch uses paid campaigns.

### Goals (Post-MVP)

- Personalize discovery: Home, search, and recommendations adapt to what each viewer likes.
- Give her one companion she can talk to and shape, so there is a friend to come back to after a series ends. The saved figure is part of that friend. The chat is never sold (section 6.13).
- Let אחראית גיימיפיקציה add the skin economy: earned points and real-money cosmetics for that companion. The chat stays free (section 6.12).
- Give viewers a community around episodes through comments.

### Non-goals (MVP)

- User-generated content or creator uploads.
- Episode comments and moderation.
- The skin economy: points, check-in, missions, the shop, and real-money cosmetics (section 6.12). אחראית גיימיפיקציה owns that design. Prices and products are not set here.
- A cash-out or a blockchain.
- The companion conversation and the saved figure (section 6.13). The prototype keeps both. They do not define the first release, and the shop does not gate them.
- Taste quiz and personalization.
- Server-side search. Client-side search is enough for about 20 series.
- Licensing, territories, and license windows.
- Admin marketing push campaigns. Basic push is in the MVP (section 6.6).
- Social profiles, following, or direct messages between viewers.
- Downloads for offline viewing.
- Languages other than English (the UI must be localization-ready).

## 4. Target users

**Open (not decided, 2026-11-11):** target audience and genre fit. The description below is the current PRD target. The first series, Wake Protocol, is sci-fi.

- **Primary:** 25–45, mostly women, mobile-only viewers who watch in short sessions (commute, breaks, before sleep) and enjoy romance, revenge, CEO, and werewolf tropes.
- **Secondary:** binge viewers who finish a series in one or two sittings and are the main payers.
- Both groups may respond to daily rewards and collectibles. That economy is Post-MVP and belongs to אחראית גיימיפיקציה (section 6.12). The companion addresses her directly. Talking to that companion is Post-MVP (section 6.13). The primary audience is women.

## 5. What exists today (prototype)

Built in Expo SDK 58 with Expo Router:

- Home: rotating hero banner, Continue watching, Trending top 10, New & exclusive, genre grid. A Recommended for you row appears from the on-device taste profile. That row is Post-MVP for launch (section 6.10).
- For You: vertical swipe feed autoplaying episode 1 of each series, with a mute toggle and English captions.
- Player: full-screen vertical episode feed, auto-advance, playback speed, episode picker sheet, like / save / share / comment rail. The Episodes button opens the picker sheet in both the player and For You. Locked episodes show a lock icon and open a paywall sheet with coins, a local VIP demo, or a simulated rewarded ad, then an "unlocked" confirmation. The charge stays on the device.
- Series page: stats, tags, expandable synopsis, numbered episode grid with watched, current, and locked states.
- Library tab: Continue watching with progress, and My list (saved series).
- Profile tab: customer ID with copy, coin balance, VIP status, and entry points to the store, account, settings, support, and the companion. Check-in, missions, points, and a skin shelf exist in the prototype and are not the profile for the first release (section 6.12).
- Account screens on the device: edit name, email, and avatar; link Apple, Google, or email as a local stand-in; settings for auto-unlock, notifications, captions, the mature filter, personalization, language, restore, privacy, sign out, and delete account. An age gate asks viewers to confirm they are 13 or older. None of this talks to Apple, Google, or a server yet.
- Store screen: coin packs and VIP plans with sample prices. No real purchases yet. It does not sell cosmetics.
- Welcome gift: a new guest receives 50 coins on first open, with a short message and a wallet entry. Whether the launched product keeps this gift, and only for organic installs, is still open (section 6.3).
- Episode comments: comment sheet over the playing video, with a profanity filter. Comments are sample data. A points grant for commenting is not part of this release.
- Companion: one screen with the figure she shaped and a chat she can keep. A floating button on Home, Library, and Profile opens it. From that screen she reshapes the figure. The name defaults to Lama and can be changed. With no API URL, or when the server reply fails, a local fallback answers so the screen works offline. A series suggestion appears in the chat only when she asks. The looks route is a placeholder, not a shop.
- Data: hardcoded catalog and comments, placeholder posters and video. With no API URL, progress, saves, likes, coins, and the companion stay on the device. With an API URL, the server ledger holds coins. Points and owned skins are not part of this release.

The UI is English and left-to-right. Client-side search and categories (section 6.7) are in place.

**Gap to MVP:** there is no backend, real Sign in with Apple or Google, server sync of progress and the wallet, RevenueCat purchases, AppLovin ads, install attribution, admin, or push yet. The paywall, locks, coins, and VIP run on the device only. Search runs on the bundled catalog. Client-side search over the catalog from the API is enough for the launch catalog, so server-side search is Post-MVP. The taste quiz, personalization, comments, the companion (chat and the saved figure), and the skin economy exist as prototype UI and are Post-MVP. The skin economy does not define this gap.

## 6. Scope

Subsections marked **MVP** are in the first release. Subsections marked **Post-MVP** are kept so that work is not lost; they are not in the first release. Items marked **Open** are not decided.

The launch catalog is about 20 series (Daniel's estimate from the team meeting on 2026-11-10, and it could be fewer). **Open:** launch with the first 10 episodes of each series and continue only the series that perform. That proposal is not decided.

Content is produced in-house. The production pipeline is owned by Daniel and Ella, not by the app team.

### 6.1 Catalog and backend (MVP)

- Series, seasons (optional), episodes, genres, tags, badges, and rankings served from an API instead of `data/catalog.ts`.
- Each series has: title, synopsis, poster (2:3), banner (16:9 or 4:5), genre, tags, rating, total episodes, free episode count, and per-episode coin price.
- Episodes stream as HLS with multiple bitrates, through Mux, with signed, expiring URLs.
- Home rows are configured from the admin: hero, trending, new, genre rows, and editorial collections.
- Asset provenance is stored for each generated asset (section 6.5).

### 6.2 Accounts (MVP)

- Guest mode by default: a device account is created silently so viewers can watch free episodes immediately.
- Sign in with Apple and Google to upgrade a guest account without losing progress, coins, or purchases. Email sign-in stays in the integration (Better Auth, still to confirm in ARCHITECTURE.md). Account linking keeps the guest's progress, coins, and purchases.
- Server-side sync of watch progress, saved list, likes, coin balance, and entitlements across devices.
- Account deletion from inside the app (required by the App Store).

### 6.3 Monetization (MVP)

- **Free episodes:** the first N episodes of each series are free (default 5–10, set per series).
- **Coins:** this is the currency the viewer pays the app to watch an episode. A locked episode does not play until that payment is made. The payment unlocks that episode for the viewer. Coin packs are sold as consumable in-app purchases. Bonus coins in the MVP come from the first purchase. Other promotions are TBD. Points are not a way to pay for an episode. Points are not in this release (section 6.12).
- **Welcome coins (open, not decided):** new viewers who did not arrive from an ad would get a small coin grant on first open, enough to unlock a few episodes beyond the free ones. Whether to do this is open.
- **VIP subscription:** weekly, monthly, and yearly auto-renewing subscriptions that unlock all episodes and remove ads.
- **Rewarded ads (MVP):** watch an ad to unlock one episode. There is no daily cap. The UA owner will set one later, if one is needed. Mediation is AppLovin MAX. The revenue model relies on ads.
- **Paywall moment:** when auto-advance reaches a locked episode, a bottom sheet offers unlock with coins, start VIP, or watch an ad. Locked tiles show a lock icon in the episode grid.
- **Auto-unlock setting:** optionally spend coins automatically on the next locked episode.
- All digital purchases go through Apple App Store and Google Play billing, via RevenueCat. Receipts are validated server-side, and entitlements are granted by the server.
- Restore purchases on both platforms.
- The wallet shows coin balance, VIP status, and transaction history (purchases and unlocks).

Coin packs and VIP are the cash shop for access. That shop is RevenueCat and is not connected yet. Cosmetic purchases are not this shop (section 6.12).

### 6.4 Install attribution and deferred deep links (MVP)

- Launch uses paid campaigns. AppsFlyer, plus the Meta and TikTok SDKs, attributes the install and opens the episode the ad promoted (deferred deep link). See the first-open flow in section 7 and UC-1.
- A dedicated UA owner runs campaigns, budget, channels, the attribution tool contract and its cost, and defines which in-app events must be sent.
- Tal owns the SDK integration, deep links, consent screens, and the accuracy of events: no duplicate purchases, the revenue definition (net or gross of store fees; that choice is still to be agreed), and refunds reversed.

### 6.5 Admin (MVP)

Minimal Next.js admin so the content team can upload and publish on their own.

- Web admin to create and edit series, upload or link episode video, set free episode count and pricing, schedule releases, order home rows, and edit the popular searches shown on the empty search state (section 6.7).
- Upload pipeline: source file → transcode to HLS renditions → thumbnail → publish.
- **AI asset provenance:** for each generated asset, record which tool and model version made it, under which plan or terms, and when, plus notes.
- Roles: admin, content editor, read-only.

**Post-MVP** (kept here so it is not lost):

- License tracking per series: licensor, territories, start and end dates, revenue share notes.
- Territories and license windows on series and collections.
- Moderator role (comments and users only), with the comment moderation queue (section 6.11).

### 6.6 Push notifications (MVP)

Basic push only.

- New episodes for saved series.
- Continue watching reminder for an unfinished series.
- Opt-in prompt only after the viewer has finished at least one episode.
- An off switch in settings.

**Post-MVP:** daily check-in reminders, and promotional campaigns sent from the admin with segmenting (all, payers, lapsed).

### 6.7 Search and categories (MVP: client-side)

**Search** runs on the device over the catalog from the API. About 20 series makes that enough. Server-side search is Post-MVP.

- Entry points: a search bar in the Home header, the search button on category pages, and tapping a tag on a series page.
- Matches title, tags, genre, tagline, and synopsis. Ranking: title prefix, then title, tag, genre, and description, with ties broken by views. Multi-word queries must match every word.
- Ignores punctuation and apostrophes (for example, "CEO's" matches "CEO"). Synonyms come later.
- Results show poster, title, genre, episode count, views, tagline, and tags, with genre filter chips when results span more than one genre.
- Tag chips on search results and category pages filter by tags (for example: CEO, revenge, second chance, werewolf), not only by genre. Several tags can be selected together, and one action clears all filters. This runs on the device.
- Empty state shows recent searches (last 8, removable one by one or all at once), popular searches managed from the admin, and the category grid.
- No-results state suggests popular searches.
- Analytics: `search` with the query, result count, and the series tapped.

**Post-MVP:** server-side search, including typo tolerance (for example, "werwolf" finds "werewolf").

**Categories**

- Two kinds: **genres** (Romance, Drama, Thriller, Revenge, Fantasy, Comedy) and **editorial collections** (Hot now, New & exclusive, One-evening binge up to 24 episodes, Long sagas with 45+ episodes).
- Each category has a name, a short description, an accent color, a cover from its top series, and a series count. Empty categories are hidden.
- Category page: header, sort by popular, top rated, or shortest, a three-column grid, and links to other categories.
- Home shows a horizontal categories row. The series page links its genre to the genre category.
- In the backend, collections are rule-based (badge, episode count, release date) or hand-picked in the admin, and can be scheduled.

**Post-MVP:** targeting collections by territory.

### 6.8 Player and discovery (MVP)

- Keep the existing vertical player, For You feed, auto-advance, speed control, and episode picker.
- Add a locked state, a paywall sheet, and an "unlocked" confirmation.
- Add subtitles (English required, more later) and a mute toggle in the feed.
- The Episodes button opens the episode picker sheet from every episode, in both For You and the player.
- Prefetch the next episode, and lower bitrate on poor connections.
- Playback uses Mux HLS and signed URLs (section 6.1).

**Post-MVP:** a comment button with a count on the action rail (section 6.11).

### 6.9 Profile tab (MVP)

A fourth tab, after Home, For You, and Library.

- **My wallet:** coin balance, VIP status and renewal date, and a transaction history (purchases and unlocks).
- **Store:** coin packs and VIP plans, with first-purchase bonuses highlighted. The store does not sell cosmetics.
- **Customer ID:** a short, human-readable ID shown in the profile with a copy button, used when a viewer contacts support.
- **Edit details:** name, email, avatar photo, and linked sign-in methods (Apple, Google, and email). Guests see a prompt to create an account.
- **Settings:** auto-unlock with coins, notifications (including the off switch), English captions, language, mature-content filter, privacy and data consent, restore purchases, sign out, and delete account.
- **Support:** FAQ, terms, and privacy policy.

**Post-MVP:**

- **Companion:** Profile opens the same companion (section 6.13). She can ask about a billing or playback problem in that chat. The customer ID is attached when a case is handed to a human. FAQ, terms, and the privacy policy stay on Support.
- **Skins and rewards:** the shop, points, check-in, and missions (section 6.12).
- **My preferences:** the taste quiz (section 6.10) with editable answers: favorite genres and tropes, disliked themes, preferred episode length, and watch times.

### 6.10 Personalization and data (Post-MVP)

- **Taste profile:** built per viewer from the taste quiz, likes, saves, completed series, drop-off points, searches, and the tags of watched series. It updates continuously as the viewer watches.
- **Taste quiz:** a short, skippable quiz (about 5 questions, with posters and tropes to pick from). It is offered after the first episode and available any time from Profile. A points grant, if she adds one, belongs to section 6.12 and is not set here.
- **Home:** a "Recommended for you" row based on the taste profile, and other rows reordered by relevance. New viewers without history get trending content until there is enough signal.
- **Search:** text match stays the main ranking signal, with a taste boost that lifts series matching the viewer's profile. The empty state adds "Because you liked ..." suggestions. Tag chips themselves are MVP and run on the device (section 6.7).
- **Data collection:** quiz events and the taste profile are Post-MVP. Viewing events, including `episode_drop`, are collected in the MVP for the production loop (section 10). Feeding those events into a taste profile is Post-MVP. Collection follows the consent rules in section 11.

### 6.11 Episode comments (Post-MVP)

- A comment button with a count in the right-side action rail in both For You and the player.
- Opens a bottom sheet over the playing video: comment list (top and newest), a composer, like, reply (one level), and report.
- Comments belong to an episode, and the series page shows the total count.
- Requires an account or a guest display name. A profanity filter runs before posting.
- Viewers can block another user, and then no longer see that user's comments.
- Moderation in the admin: report queue, hide or delete comments, and mute or ban users.

### 6.12 Gamification and the skin economy (Post-MVP)

Not in the first release. This is a handoff, not the design.

אחראית גיימיפיקציה owns skins, the shop, points, real-money cosmetics, and the rest of gamification, including check-in and missions. She decides the catalog, ownership, equipping, what is earned, and what is sold.

- Points are earned by playing. They do not unlock an episode.
- Cosmetic looks can also be bought with real money. How earned points and real-money purchases sit together is hers. Prices and products are not set here.
- Friendship and the chat are never paywalled. Coins stay the currency for a locked episode (section 6.3).
- The figure she shapes is the companion (section 6.13), not this shop.

### 6.13 Companion (Post-MVP)

The companion is one friend. She shapes the figure and talks to it. Suggesting a series, or helping with a charge, can happen inside that friendship. Neither one is the job.

This section is Post-MVP. It does not wait on the skin shop (section 6.12). The prototype already keeps the chat and the saved figure. The looks route is only a placeholder.

**Who it is**

- Her closest friend in the app. She can talk, vent, ask for advice, and consult.
- The voice speaks to her directly, warm and plain. The primary audience is women (section 4). The companion is not a widget, a narrator, or a help desk.
- One stable personality. The default name is Lama. She can rename it. The name and the figure stay together.
- It remembers her: her name, the name she gave it, the look, and what she has told it that a friend would keep. Memory is that short record plus the conversation. It is not a copy of the wallet.
- Boundaries. It stays a friend. It does not sexualize the relationship, does not give medical, legal, or financial orders, and refuses requests to harm someone. If she is in crisis it points her to emergency help and stays with her. It never spends coins or changes a setting unless she confirms that action in the app. It does not pretend to be a human agent. The chat is never paywalled.

**Talking**

- The chat continues across visits. History is kept.
- She can talk about her day, a decision, or a feeling. The companion answers as that friend.
- If she asks what to watch, or the talk turns to shows, it can suggest 1–3 series from the catalog, as cards she can open. That is a side behavior.
- If she asks about coins, a locked episode, or playback, it can look at her wallet and purchase history. When it cannot fix the problem, it hands the conversation to a human with the customer ID and the transcript, and tells her what to expect. FAQ, terms, and the privacy policy stay on Support.

**How it is built**

- The app is the chat. It sends the recent messages and the short memory to `POST /companion/messages` on our API (the TypeScript API in ARCHITECTURE.md), with the same session as the rest of the app.
- The API does not store the transcript. It calls an OpenAI-compatible LLM through a provider interface and returns the reply. The provider can be swapped. The key, base URL, and model stay on the server.
- The model does not call purchases or unlocks. Those stay explicit actions in the app.
- The device keeps the history. With no API URL, or when the reply call fails, a local fallback answers, so the screen works offline. The fallback is not the shipped voice.
- What is sent to the model vendor is the conversation and the short memory. The wallet is included only when she asked about a purchase, a balance, or an unlock.

**The figure**

A character creator, in the spirit of The Sims, for this one companion:

- Name.
- Body: gender presentation, height, shoulders, waist, hips.
- Face: shape, brows, nose, eyes, eye color, lips.
- Skin tone, hair style, hair color.
- Outfit color and glasses.

The look is saved on the device, and on the account when the API is on. The same look is the figure beside the chat, the floating button, and the friend on Profile. Buying a cosmetic is not part of saving this look (section 6.12).

**One screen**

- The companion screen shows the figure she shaped and the chat.
- From that screen she opens the creator.
- A floating button on Home, Library, and Profile opens the same companion. It does not cover the full-screen player.
- Changing the look does not start a new companion and does not wipe the chat.
- Chat, advice, and the friendship do not require a purchase.

## 7. Key flows

1. **First open (MVP):** a guest account is created silently, then the app checks install attribution.
   - **From an ad:** the app opens straight into the series and episode promoted in that ad (deferred deep link).
   - **Organic:** For You autoplays.
   - **Open:** welcome coins for organic installs (section 6.3). This flow does not grant them until that decision is made.
   - **Post-MVP:** after the first episode, the viewer is offered the optional taste quiz (section 6.10).

```mermaid
flowchart TD
    install[Install and open] --> attr{Came from an ad?}
    attr -->|yes| deep["Open the episode promoted in the ad"]
    attr -->|no| feed[For You]
```

2. **Paywall (MVP):** free episodes end → paywall sheet → coins, VIP, or ad → playback continues with no extra taps.
3. **Return visit (MVP):** push or app open → Continue watching → resumes at the saved second. Push is the basic set in section 6.6.
4. **Upgrade account (MVP):** prompt after first purchase or on a second device → sign in with Apple, Google, or email → everything syncs.
5. **Publish (MVP):** content editor uploads a series, records asset provenance, transcoding runs, the release is scheduled, and the series goes live.
6. **Taste quiz (Post-MVP):** prompt after the first episode, or Profile → My preferences → pick genres, tropes, and posters → Home and search update. A points grant, if any, is section 6.12.
7. **Skin economy (Post-MVP):** owned by אחראית גיימיפיקציה (section 6.12). Earned points and real-money cosmetics. Not in the first release. The chat is never paywalled.
8. **Comment (Post-MVP):** comment button in For You or the player → sheet opens over the playing video → post, like, or reply. A points grant, if any, is section 6.12.
9. **Companion (Post-MVP):** tap the companion → the figure she shaped is there, with the chat → she talks, or opens the creator. If she asks what to watch, cards appear in the chat. If she asks about a charge or a lock and it cannot be fixed, the chat is handed to a human with the customer ID. A skin purchase is not part of this flow.

## 8. User stories and use cases

### 8.1 User stories

Each story follows the format "As a [user], I want [goal], so that [reason]", followed by acceptance criteria that define when it is done. Stories are marked **MVP**, **Post-MVP**, or **Open**.

**Discovery and playback (MVP)**

**US-01 · Watch without signing up (MVP)**
As a new viewer, I want to start watching right away without creating an account, so that I can decide if I like the app before committing.
- A guest account is created silently on first open.
- The first frame plays within 2 seconds at p75.
- No sign-up prompt appears before the first episode ends.

**US-02 · See all episodes from any episode (MVP)**
As a viewer, I want to open the full episode list from the episode I'm watching, so that I can jump ahead or go back.
- The Episodes button opens the episode picker sheet in both For You and the player.
- Watched, current, and locked episodes are visually distinct.
- Tapping an unlocked episode plays it. Tapping a locked episode opens the paywall sheet.

**US-03 · Resume where I stopped (MVP)**
As a returning viewer, I want to continue a series from the exact second I stopped, so that I don't have to search for my place.
- Library → Continue watching lists unfinished series, most recent first.
- Playback resumes at the saved second.
- After sign-in, progress is the same on every device.

**Monetization**

**US-04 · Unlock the next episode without leaving the story (MVP)**
As a viewer who reached a locked episode, I want to unlock it from inside the player, so that the cliffhanger isn't interrupted.
- The paywall sheet opens automatically when auto-advance reaches a locked episode.
- It offers coins, VIP, and a rewarded ad.
- After a successful unlock, playback starts without extra taps.
- If the payment fails or is cancelled, the sheet stays open with a clear message.

**US-05 · Welcome coins for new organic viewers (Open)**
As a new viewer who found the app on my own, I want a few free coins, so that I can try more episodes before paying.

This story is not decided. If it is accepted, the criteria below apply.
- Granted once per account on first open, only for installs not attributed to an ad.
- A short message explains the gift and the new balance.

**Profile (MVP, except where marked)**

**US-06 · Wallet in one place (MVP)**
As a viewer, I want to see my coins, VIP status, and history in one screen, so that I know what I have and what I spent.
- Profile → My wallet shows coin balance and VIP status with renewal date.
- Transaction history is sorted newest first and includes purchases and unlocks.

**US-07 · Customer ID for support (MVP)**
As a viewer with a problem, I want to copy my customer ID, so that support can find my account quickly.
- The customer ID is visible in Profile with a copy button.
- **Post-MVP:** the same ID is attached automatically when the companion escalates to a human.

**US-08 · Manage my account (MVP)**
As a viewer, I want to update my details and settings, so that the app works the way I want.
- I can edit name, email, and photo, and link Apple, Google, or email sign-in.
- Settings include auto-unlock, notifications (with an off switch), English captions, language, mature filter, data consent, restore purchases, sign out, and delete account.
- Account deletion works fully inside the app.

**Personalization (Post-MVP)**

**US-09 · Tell the app what I like (Post-MVP)**
As a viewer, I want to answer a short quiz about my taste, so that recommendations fit me from the start.
- The quiz has about 5 questions and can be skipped.
- It is offered after the first episode and available any time from Profile → My preferences.
- Answers can be edited later. A points grant, if any, is section 6.12 and is not set here.

**US-10 · Home recommends series I'll like (Post-MVP)**
As a viewer, I want Home to show series that match my taste, so that I find my next binge quickly.
- A "Recommended for you" row appears after the quiz or after enough likes and completions.
- Series the viewer already finished are excluded.
- Viewers without enough signal see trending content instead.

**US-11 · Search that knows my taste (Post-MVP)**
As a viewer, I want search results to consider what I like, so that the most relevant series show first.
- Series that match the query always rank above series that don't.
- Among similar text matches, series matching the taste profile rank higher.

**US-12 · Filter by tags (MVP on the device; taste ranking is Post-MVP)**
As a viewer, I want to filter by tags like "CEO" or "revenge", so that I find exactly the trope I'm in the mood for.
- Tag chips appear on search results and category pages (client-side, section 6.7).
- Several tags can be selected together, and one action clears all filters.

**Comments (Post-MVP)**

**US-13 · Comment without stopping the episode (Post-MVP)**
As a viewer, I want to comment on an episode while it plays, so that I can react to the cliffhanger in the moment.
- The comment sheet opens over the playing video.
- A new comment appears immediately after posting, and the count updates.
- Comments with profanity are blocked with a clear message.

**US-14 · Report an offensive comment (Post-MVP)**
As a viewer, I want to report an offensive comment, so that the community stays pleasant.
- Every comment has a report action.
- A reported comment is hidden for the reporter right away and enters the admin queue.
- I can also block the author, so I no longer see any of their comments.

**Gamification (Post-MVP)**

Owned by אחראית גיימיפיקציה (section 6.12). Not in the first release. Amounts, missions, and products are hers.

**US-15 · Daily check-in (Post-MVP)**
As a returning viewer, I want a reason to open the app, so that coming back feels rewarded.
- The reward, if it grants points, does not grant coins.
- The streak and the amounts are not set here.

**US-16 · Missions (Post-MVP)**
As a viewer, I want goals beyond pressing play, so that there is more to come back for.
- The goals and the rewards are not set here.

**US-17 · A look for the companion (Post-MVP)**
As a viewer, I want cosmetic looks for the friend I shaped, so that I can change how they appear.
- Looks can be earned with points and bought with real money. Catalog, ownership, and equipping are not set here.
- The chat does not require a purchase. Shaping the figure is US-18.

**Companion (Post-MVP)**

**US-18 · Talk to my companion (Post-MVP)**
As a viewer, I want to talk to my companion the way I talk to a close friend, so that I can vent, ask for advice, or check in.
- The companion screen shows the figure I shaped and the chat.
- I can set the name, body, face, skin, hair, and outfit. The look is saved and shown beside the chat, on the floating button, and on Profile.
- The conversation continues from the last visit.
- The companion uses my name and remembers what I have told it.
- I can talk without buying anything.
- If I ask what to watch, I get 1–3 series as tappable cards. The chat does not open with a recommendation.

**US-19 · Ask my companion when something is wrong (Post-MVP)**
As a viewer who already talks to my companion, I want to ask about a billing or playback problem, so that I do not have to start in a help desk.
- When I ask, the companion can see my wallet and purchase history.
- If it cannot solve the issue, it hands the chat to a human with my customer ID and the transcript.
- I am notified when a human replies.
- It does not spend coins unless I confirm.
- Support still holds FAQ, terms, and the privacy policy.

**Admin**

**US-20 · Publish a series (MVP)**
As a content editor, I want to publish a series on my own, so that I don't depend on engineering.
- I can upload episodes, set the free episode count, price, and release date.
- I record asset provenance for each generated asset: tool, model version, plan or terms, when, and notes.
- The series goes live automatically at the scheduled time.

**US-21 · Moderate comments (Post-MVP)**
As a moderator, I want to handle reported comments, so that the community stays safe and the app meets store rules.
- The report queue shows the comment, its episode, and the reporter count.
- I can hide or delete comments, and mute or ban users.
- Reports are handled within 24 hours.

### 8.2 Use cases (critical flows)

**UC-1 · First open from an ad (MVP)**

| Field | Details |
| --- | --- |
| Actor | New viewer who tapped an ad for a specific series |
| Goal | Watch the episode promoted in the ad, immediately |
| Preconditions | App not installed. The ad carries a campaign and target episode. |
| Trigger | The viewer installs and opens the app for the first time. |
| Related | US-01, sections 6.2, 6.3, 6.4, 7 |

Main flow:
1. The app creates a guest account in the background.
2. The app reads the install attribution and finds the target series and episode.
3. The player opens directly on that episode and starts playing.
4. The `install_attributed` event is sent with the campaign and episode.

Alternate flows:
- **2a. No attribution found:** the app treats the install as organic and opens For You. Welcome coins (US-05) are an open decision and are not part of this flow until that decision is made.
- **3a. Target episode is unavailable in the viewer's territory (Post-MVP):** the app opens the series page, or For You if the series is unavailable. Territory limits apply only if licensing returns (section 6.5).
- **3b. Target episode is locked:** the paywall sheet opens on top of the episode.

**Post-MVP:** after the episode ends, the app offers the optional taste quiz.

Postconditions: the viewer is watching the promoted content, and the install is attributed to the campaign. Which attribution events are sent is defined with the UA owner (section 6.4).

**UC-2 · Unlock a locked episode (MVP)**

| Field | Details |
| --- | --- |
| Actor | Viewer watching a series |
| Goal | Continue to the next episode after the free ones end |
| Preconditions | The next episode is locked, and the viewer is not VIP. |
| Trigger | Auto-advance reaches a locked episode, or the viewer taps a locked episode. |
| Related | US-04, section 6.3 |

Main flow:
1. The paywall sheet opens with the episode price, the viewer's coin balance, VIP plans, and a rewarded ad option.
2. The viewer chooses to unlock with coins.
3. The server checks the balance, deducts the coins, and grants the entitlement.
4. The sheet shows an "unlocked" confirmation and playback starts.

Alternate flows:
- **2a. Not enough coins:** the sheet shows coin packs. After a successful purchase, the flow continues at step 3.
- **2b. VIP:** the viewer subscribes through the store. After validation, all episodes unlock and playback starts.
- **2c. Rewarded ad:** the viewer watches an ad to the end, then the episode unlocks. There is no daily cap. The UA owner will set one later, if one is needed.
- **2d. Auto-unlock is on:** steps 1–2 are skipped when the balance is enough.
- **3a. Purchase fails or is cancelled:** the sheet stays open with a message, and nothing is charged.

Postconditions: the episode is unlocked on all the viewer's devices, and `unlock_coins`, `unlock_ad`, or `subscription_start` is sent.

**UC-3 · Complete the taste quiz (Post-MVP)**

| Field | Details |
| --- | --- |
| Actor | Viewer |
| Goal | Get recommendations that fit their taste |
| Preconditions | The viewer finished at least one episode, or opened Profile → My preferences. |
| Trigger | The quiz prompt appears, or the viewer opens it from Profile. |
| Related | US-09, US-10, US-11, section 6.10 |

Main flow:
1. The app shows about 5 questions with posters and tropes to pick from.
2. The viewer answers all questions.
3. The answers are saved to the taste profile.
4. Home shows a "Recommended for you" row, and search uses the new profile.

Alternate flows:
- **1a. The viewer skips:** the app does not ask again in the same session, and the quiz stays available from Profile.
- **2a. The viewer leaves halfway:** the answers given so far are saved.

Postconditions: the taste profile is updated, and `quiz_complete` is sent. A points event, if the later economy grants one, is section 6.12.

**UC-4 · Spend time with the companion (Post-MVP)**

| Field | Details |
| --- | --- |
| Actor | Viewer |
| Goal | Talk to her companion, and see the figure she shaped |
| Preconditions | The companion exists on the device. A purchase is not required. |
| Trigger | She taps the companion button, or Profile → Your friend. |
| Related | US-18, US-19, section 6.13 |

Main flow:
1. The companion screen opens with the saved figure and the conversation so far.
2. She sends a message.
3. The companion replies in the same thread, using what it remembers about her.
4. She can leave and come back to the same conversation and the same figure.

Alternate flows:
- **2a. She opens the creator:** she changes the name, body, face, hair, or clothes. The figure updates beside the chat. The conversation stays.
- **2b. She asks what to watch:** the companion suggests 1–3 series as cards. She can open one. The chat is still a conversation.
- **2c. She asks about a locked episode or a charge:** the companion checks the wallet. If it cannot fix it, it hands the chat to a human with the customer ID and the transcript, and tells her a person will reply.
- **2d. The request is unsafe:** the companion refuses, stays kind, and does not leave the friendship.
- **3a. No API URL, or the reply call fails:** the reply comes from the local fallback and the history stays on the device.

Postconditions: the conversation and the look are saved. `companion_open` and `companion_message` are sent. `support_escalation` is sent only when a human handoff happens.

**UC-5 · Skin economy (Post-MVP)**

Not a launch flow. אחראית גיימיפיקציה owns check-in, missions, points, the catalog, and real-money cosmetics (section 6.12). This document does not set the steps, the prices, or the products. The chat is never part of the sale.

## 9. Success metrics

MVP metrics:

| Metric | MVP target |
| --- | --- |
| Time to first frame | < 2 s at p75 |
| Day-1 retention | ≥ 35% |
| Day-7 retention | ≥ 15% |
| Episodes per session | ≥ 8 |
| Paywall view → unlock or purchase | ≥ 8% |
| Payer conversion (30 days) | ≥ 3% |
| Playback errors | < 1% of starts |
| Day-30 retention | ≥ 7% |

Post-MVP metrics (kept, not launch targets):

| Metric | Target |
| --- | --- |
| Taste quiz completion (of viewers offered it) | ≥ 40% |
| Comments per 100 episode views | ≥ 1 |
| Viewers with a 3+ day check-in streak (of weekly actives) | ≥ 20%. The streak rule is not set here (section 6.12). |
| Companion sessions per daily active user | ≥ 0.3 |
| Viewers who message the companion and return to the same chat within 7 days | ≥ 25% |

The targets are initial guesses, to be revisited after the first 4 weeks of data.

## 10. Analytics events

**MVP:** `app_open`, `feed_view`, `series_view`, `episode_start`, `episode_complete`, `episode_drop` (with second), `paywall_view`, `unlock_coins`, `unlock_ad`, `purchase_start`, `purchase_success`, `subscription_start`, `subscription_renew`, `subscription_cancel`, `search`, `push_open`, `save`, `like`, `share`, `install_attributed` (with campaign and target episode), `store_view`.

`episode_drop` is the drop-off data the production loop uses to decide which series continue (section 2).

**Post-MVP:** `quiz_complete`, `preferences_update`, `comment_post`, `comment_like`, `comment_report`, `points_earn` (with source), `points_spend`, `mission_complete`, `checkin`, `companion_open`, `companion_message`, `support_escalation`.

Attribution events are defined together with the UA owner, who decides which in-app events must be sent (section 6.4). Tal owns accuracy: no duplicate purchases, the revenue definition (net or gross of store fees, still to be agreed), and refunds reversed. Product analytics for the MVP events above go to PostHog.

## 11. Non-functional requirements

- Platforms: iOS 17+ and Android 10+. Web is not a launch target.
- Content protection: signed, expiring HLS URLs. DRM (FairPlay and Widevine) only if a future distribution partner requires it.
- Performance: 60 fps scrolling in the feed, a capped number of active video players, and the first frame within 2 seconds at p75. Measure the cold-start and database latency of playback early; that request sits on this path (ARCHITECTURE.md).
- Accessibility: Dynamic Type, screen reader labels on all controls, captions.
- Localization-ready UI strings, LTR for launch, with RTL support kept for later.
- Privacy: GDPR and CCPA consent, a consent screen (Google UMP) for GDPR regions, App Tracking Transparency on iOS before any ad tracking, and an age gate of 13+ (or 17+ depending on content ratings). Install attribution respects App Tracking Transparency.

**Post-MVP:**

- Personalization data: viewers can see and reset their taste profile, and opt out of personalized recommendations in settings.
- Comments: report, block, and moderation tools are required by App Store and Google Play rules for user-generated content. Reported comments are reviewed within 24 hours.
- Companion: the conversation and a short memory stay on the device. The model sees that memory and the recent messages. The wallet is included only when she asked about a purchase, a balance, or an unlock. The provider is our API calling an LLM, and the key stays on the server. The companion never spends coins without an explicit confirmation. The chat is never paywalled.

## 12. Legal

- Rights in the AI-generated content: who owns the series, the episodes, and the other generated assets.
- Commercial-use terms of each AI tool used in the pipeline, matched to the provenance record (tool, model version, plan or terms, and when).
- IP assignment to the company from every contributor.
- Company registration is a prerequisite (with the other company setup in ARCHITECTURE.md, Dependencies and prerequisites). It is not an engineering task.
- Terms of service, privacy policy, a subscription terms screen, and an auto-renew disclosure per App Store rules.
- Content ratings per series, with a mature-content filter.

**Post-MVP** (the earlier licensing requirements, kept if a distribution partner needs them):

- Every series has a signed license covering territories, the window, and whether ads and paid unlocks are allowed.
- Credits and licensor attribution shown on the series page if the contract requires it.

## 13. Phasing

Aligned with ARCHITECTURE.md section 12. The estimate is Tal's, made on 2026-11-11, at a pre-funding pace of 8 hours per week. The months are cumulative from the start, shown as optimistic / expected / pessimistic.

**To re-estimate.** This estimate was made before rewarded ads, attribution, and push were added to the MVP. Production pace is the main dependency for launch: M2 includes waiting for content from production (Daniel and Ella).

Consent, the age gate, and rewarded ads are in M1, so the paywall can offer an ad. Attribution and basic push are in M2 and reuse those consent screens. That split is a planning choice. The month numbers were not rebuilt around it.

| Phase | Cumulative months (optimistic / expected / pessimistic) | Scope |
| --- | --- | --- |
| M0 — foundation | 1 / 1.5 / 2 | Backend and API, guest accounts, catalog from the API, client-side search, Mux HLS with signed URLs, progress, saves, and likes sync, Sentry, PostHog. Measure playback latency. |
| M1 — payments | 1.5 / 2 / 3 | Free episode limit, coins, VIP, paywall sheet, RevenueCat (receipt validation, restore, wallet and transaction history), Sign in with Apple and Google, account linking, account deletion, rewarded ads (AppLovin MAX), consent (ATT, GDPR/UMP), age gate |
| M2 — operations | 3 / 4 / 6 | Minimal Next.js admin, upload pipeline, scheduling, AI asset provenance, basic push, AppsFlyer plus Meta and TikTok (attribution and deferred deep links). Includes waiting for content from production. |
| Launch | 6 / 8 / 10 | Launch-ready. Nir (senior developer) reviews the code before launch. Catalog of about 20 series (could be fewer). English-first. Soft launch in 1–2 English-speaking countries, then expand (the original PRD default). Open: the UA owner and Daniel decide. A soft launch is a go-to-market choice set through App Store and Google Play country availability; it needs no territory code and is not related to licensing. The first-10-episodes proposal is open (section 6). |

**Post-MVP** (not in the phases above):

- Episode comments and moderation.
- The skin economy (section 6.12): points, check-in, missions, the shop, and real-money cosmetics. Owned by אחראית גיימיפיקציה. The chat is never paywalled. Prices and products are not set here.
- Companion conversation and the saved figure (section 6.13). The prototype already has both. They are not blocked by the shop.
- Taste quiz and personalization, including personalized search.
- Server-side search.
- Licensing, territories, and license windows.
- Admin marketing push campaigns.

Prerequisites that are not engineering tasks (company registration, bank account, developer accounts, paid-apps agreements, domain and website) are listed in ARCHITECTURE.md, Dependencies and prerequisites. Ad networks usually approve only live apps, so ad revenue can only be measured after launch.

Welcome coins for organic installs stay open. They are not in a phase until that decision is made.

## Appendix A. Glossary

| Term | Meaning |
| --- | --- |
| Series | A short drama made of 20–100 vertical episodes. |
| Episode | A single 1–3 minute part of a series. |
| Free episodes | The first episodes of a series that anyone can watch without paying. |
| Locked episode | An episode that requires coins, VIP, or a rewarded ad to watch. |
| Unlock | Granting a viewer permanent access to a locked episode. |
| Paywall | The bottom sheet that offers ways to unlock a locked episode. |
| Coins | The hard currency for a locked episode. The episode does not play until the coins are paid, and that payment unlocks it. Bought in packs, or received as bonus coins. In the MVP, bonus coins come from the first purchase. Welcome coins are an open decision. Points do not pay for episodes. |
| Points | Post-MVP. Earned by playing, for cosmetics. Looks can also be bought with real money. Not a way to unlock an episode. Catalog and prices are not set here (section 6.12). |
| VIP | An auto-renewing subscription that unlocks all episodes and removes ads. |
| Rewarded ad | A video ad the viewer chooses to watch in exchange for unlocking an episode. |
| Welcome coins | Open, not decided. A one-time coin gift for new viewers who did not arrive from an ad. |
| Auto-advance | Playing the next episode automatically when the current one ends. |
| Auto-unlock | A setting that spends coins on the next locked episode without asking. |
| For You | The vertical swipe feed that autoplays the first episode of different series. |
| Genre | A broad content type, such as Romance or Thriller. |
| Tag / trope | A specific story theme, such as CEO, revenge, or werewolf. Used for search and filtering. |
| Collection | An editorial group of series, such as "Hot now". Rule-based or hand-picked. |
| Taste profile | Post-MVP. What the app knows about a viewer's preferences, built from the quiz and their behavior. |
| Taste quiz | Post-MVP. A short questionnaire about the viewer's preferences. |
| Streak | Post-MVP. Consecutive days of a check-in, if אחראית גיימיפיקציה ships one (section 6.12). The rule is not set here. |
| Daily check-in | Post-MVP. A return reward in the skin economy (section 6.12). Not in the first release. |
| Mission | Post-MVP. A goal in that same economy. Not set here. |
| Companion | Post-MVP. One friend in the app. She shapes the figure and talks to it. Suggesting a series or answering a support question is something the friend can do, not the product. The chat is never sold (section 6.13). |
| Create-A-Lama | The character creator for that companion: name, body, face, skin, hair, and outfit. Part of section 6.13, not the shop. Saved on the device, and on the account when the API is on. |
| Skin | Post-MVP. A cosmetic for that companion. Ownership and purchase, with earned points and with real money, are section 6.12. The chat does not require one. |
| Gamification owner | אחראית גיימיפיקציה. Owns skins, the shop, points, real-money cosmetics, and gamification. No name is set here. |
| Customer ID | A short, unique ID shown in Profile, used to identify the viewer in support. |
| Tier 1 support | Post-MVP. A human handoff from the companion when a practical problem is beyond it. Not the companion's job. |
| Escalation | Post-MVP. Handing a conversation from the companion to a human agent, with the customer ID and the transcript. |
| Guest account | An account created automatically on the device, without sign-up. |
| Entitlement | A server record that a viewer has access to an episode or to VIP. |
| Install attribution | Identifying which ad or campaign led to an install. |
| Deferred deep link | A link that opens specific content in the app on first launch, even if the app was installed after the link was tapped. |
| UA owner | The person who runs user acquisition: campaigns, budget, channels, the attribution tool contract and its cost, and which in-app events must be sent. |
| Asset provenance | A record of which AI tool and model version made an asset, under which plan or terms, and when, plus notes. |
| Territory | Post-MVP. A country or region where a series would be limited to showing. The MVP does not license content and does not gate the catalog by territory. |
| License window | Post-MVP. The start and end dates during which a licensed series could be shown. Not used in the MVP. |
| HLS | The video streaming format used to deliver episodes at different qualities. |
| DRM | Technology that protects video content from being copied. Used only if a future distribution partner requires it. |
| Admin | The web tool the content team uses to upload and publish series. |
| MVP | Minimum viable product: the first version that goes to market. |
