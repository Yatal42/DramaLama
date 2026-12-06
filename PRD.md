# DramaLama — Product Requirements Document

## 1. Summary

DramaLama is a game-like retention product. The content is vertical, short-episode drama (1–3 minutes per episode, 20–100 episodes per series). Viewers swipe through episodes full-screen. The companion is a primary pillar, not a side widget: one friend she shapes and talks to, and a reason to come back after a series ends (section 6.13). The chat is never sold.

On 2026-12-06 marketing published dramalama.tv. The free card on that page is a free start: "Hooked in 60 seconds. Start any series free." (section 6.14). Ads play for a viewer without VIP. Exclusive scenes play only with VIP. Coin packs, the 10-coin price on a later episode, and the paywall are still what the prototype does (section 6.3). Whether that coin gate stays after the free start is for אחראית גיימיפיקציה on 2026-12-07. Cosmetic looks are not for sale in the app (section 6.12).

Launch market is international, English-first. We produce our own vertical micro-dramas in-house with an AI production pipeline (reference-based video models such as Kling, Veo 3.1, and Seedance 2.0). The production pipeline is owned by Daniel and Ella, not by the app team. The launch catalog is about 20 series (Daniel's estimate from the team meeting on 2026-11-10, and it could be fewer).

The same page also promises a community vote that decides the next season, a fan community, collectibles, and waitlist referral rewards (section 6.14). Those are recorded. The vote, the community, and the age on the privacy policy stay Open. The free-start decision does not decide them.

## 2. Background and problem

### The problem

- Viewers want emotionally gripping stories that fit into a few spare minutes: a commute, a break, or before sleep. Traditional streaming is built for 45-minute episodes on a TV, not for one-handed viewing on a phone.
- Existing short-drama apps solve the format, but most of them feel the same: aggressive paywalls, generic discovery that ignores what the viewer likes, and little reason to come back once a series ends.
- Support in these apps is usually an email form, so payment and unlock problems turn into churn and bad reviews.

### The opportunity

- Vertical short drama is a fast-growing category, led by apps from China-based studios expanding to English-speaking markets. The format has proven that viewers will pay per episode for cliffhanger-driven stories.
- We produce episodes in-house, quickly and at low cost, with the AI pipeline. Drop-off data then decides which series continue: series that hold viewers get more episodes, and series that do not, stop. That production speed and that data loop are the advantage.

**Open (2026-12-06):** dramalama.tv says the community vote decides which story gets the next season (section 6.14). This section still says drop-off data decides. Both are recorded. Neither replaces the other until that item is decided.

### Competitors

| App | What it does well | Gap we target |
| --- | --- | --- |
| ReelShort | Strong original catalog and brand, effective paywall placement | Little personalization or reason to stay after a series ends |
| DramaBox | Large catalog, frequent new releases | Generic discovery, coin-heavy monetization |
| ShortMax and similar apps | Fast-follower catalogs and aggressive promotions | Similar experience across apps, weak community and support |

The companion and earnable coins are in the app. Personalization as the discovery system, a moderated community, and a skin shop are not. The advantage at launch is still in-house AI production, the drop-off data loop, and time spent with the companion and the ads.

### How DramaLama is different

- **In-house AI production:** our own vertical micro-dramas, made quickly and at low cost, without a licensed catalog.
- **A data loop:** drop-off data decides which series continue.
- **One companion, her closest friend:** she shapes the figure and talks to it. She can vent, ask for advice, and consult. Suggesting a series is something that friend can do. It is not a help desk and it is not sold (section 6.13).
- **Coins a viewer can earn:** welcome coins, comment coins, check-in, missions, and a capped rewarded ad all add bonus coins (section 6.3). After those coins are spent, the next locked episode needs more bonus coins or VIP.
- **A reason to open the app again:** the companion stays, and Profile has a daily check-in and three daily missions. The reward is bonus coins (section 6.3).

**Promised on dramalama.tv and not in the app (section 6.14):** the series are free to watch, her vote decides who gets season 2, she talks with other fans, and she earns collectibles by watching, voting, and inviting friends. A Founding Fan badge goes only to people who join the waitlist before launch.

**Not shipped** (kept from the earlier product direction):

- **Personalized discovery as a launch system:** a taste quiz and a Recommended row exist in the app and grant nothing. Treating that profile as the discovery system is still later (section 6.10).
- **A skin shop:** the Looks screen says cosmetics are not part of this version. The API can price and sell looks for points, and there is no shop screen and no real-money cosmetics (section 6.12). The chat is never paywalled.
- **A moderated community:** the comment sheet is in the app, on this device, with sample comments. A server comment store and a moderation queue are not (section 6.11).

## 3. Goals and non-goals

### Goals (MVP)

- Make the first episode start within 2 seconds of opening a series or the For You feed.
- Keep viewers watching through a series with auto-advance and resume-anywhere. The free card is a free start, not a free series (section 6.3). The prototype still opens a coin paywall on a later episode.
- Ads play for a viewer without VIP. Exclusive scenes play only with VIP (section 6.3). Whether a normal episode after the start still costs coins is for אחראית גיימיפיקציה on 2026-12-07.
- Give her one companion she can talk to and shape, so there is a friend to come back to. The chat is never sold (section 6.13).
- Give the content team a self-serve admin to upload and publish in-house series, including provenance for each AI-generated asset, without engineering help.
- Sync watch progress, saves, likes, and the wallet across devices.
- Attribute installs and open the episode a paid campaign promoted (deferred deep links). Launch uses paid campaigns.

### Goals (Post-MVP)

- Personalize discovery: Home, search, and recommendations adapt to what each viewer likes.
- Let אחראית גיימיפיקציה add a skin shop. The chat stays free. That shop is not in the app, and the daily earn loop does not mint a separate points balance for it (section 6.12).
- Store comments on the server and moderate them. The comment sheet and the silent coin grant are already in the app (sections 6.3 and 6.11). The public site also promises a community fans share with each other (section 6.14).
- Keep the other promises on dramalama.tv (section 6.14): a vote that can decide the next season, collectibles, and the waitlist referral rewards (Founding Fan badge, a free week of VIP for 3 friends, a mystery reward for 10). The free start, ads for non-subscribers, and exclusive scenes for subscribers are already decided (section 6.3).

### Non-goals (MVP)

- User-generated content or creator uploads. A story idea submitted on the dramalama.tv vote form is an idea the team may use (section 6.14). It is not an upload into the app.
- A server comment store and a moderation queue. The on-device comment sheet is in the app (section 6.11).
- A cosmetic shop and real-money looks (section 6.12). Daily check-in and missions are in the app. Their reward is bonus coins (section 6.3).
- A cash-out or a blockchain.
- Paywalling the companion, or a second companion. The chat and the saved figure are in the app (section 6.13).
- Taste quiz and personalization.
- Server-side search. Client-side search is enough for about 20 series.
- Licensing, territories, and license windows.
- Admin marketing push campaigns. Basic push is in the MVP (section 6.6).
- Social profiles, following, or direct messages between viewers.
- Downloads for offline viewing.
- Languages other than English (the UI must be localization-ready).

## 4. Target users

**Open (not decided, 2026-11-11):** target audience and genre fit. The description below is the current PRD target. The first series, Wake Protocol, is sci-fi.

dramalama.tv states the audience directly: made for women, by women. The shows are written, produced, and run by women, for women. The heroines win: no damsels in distress, and she gets the last word. The public catalog on that page is romance (section 6.14), which matches the tropes below more closely than Wake Protocol does.

- **Primary:** 25–45, mostly women, mobile-only viewers who watch in short sessions (commute, breaks, before sleep) and enjoy romance, revenge, CEO, and werewolf tropes.
- **Secondary:** binge viewers who finish a series in one or two sittings and are the main payers.
- Both groups get the companion and a daily check-in in the app. Check-in grants bonus coins (section 6.3). A cosmetic shop is not in the app. The companion addresses her directly (section 6.13). The primary audience is women.

DramaLama is for people aged 16 and over. The app age gate asks viewers to confirm they are 16 or older before the welcome gift (sections 5 and 11). The site privacy policy uses the same age.

## 5. What exists today (prototype)

Built in Expo SDK 58 with Expo Router:

- Home: rotating hero banner, Continue watching, Trending top 10, New & exclusive, genre grid. A Recommended for you row appears from the on-device taste profile. That row is Post-MVP for launch (section 6.10).
- For You: vertical swipe feed autoplaying episode 1 of each series, with a mute toggle and English captions.
- Player: full-screen vertical episode feed, auto-advance, playback speed, episode picker sheet, like / save / share / comment rail. The Episodes button opens the picker sheet in both the player and For You. A locked episode shows a lock and a paywall: 10 coins, VIP plans, or a 25-second ad placeholder that cannot be skipped and adds bonus coins. Likes and shares do not grant coins. Saving a series and watch progress are the return path in Library.
- Series page: stats, tags, expandable synopsis, numbered episode grid with watched, current, and locked states. The line under the title says how many episodes are free, then 10 coins.
- Library tab: Continue watching with progress, and My list (saved series).
- Profile tab: customer ID with copy, coin balance, VIP status, the companion ("Your friend"), and a card titled "Earn coins". That card is daily check-in and three missions. They grant bonus coins. There is no 0/10 counter. Looks is a row that says "Not in this version".
- Account screens: edit name, email, and avatar color; link Apple, Google, or email; settings for auto-unlock, notifications, captions, the mature filter, personalization, language, restore, privacy, sign out, and delete account. An age gate asks viewers to confirm they are 16 or older before the welcome gift. With an API URL, profile fields and those settings sync. Store billing does not.
- Store screen: coin packs and VIP plans with sample prices. With no API, a demo purchase grants coins or VIP on the device. With an API, the button does not grant them until a store receipt arrives. It does not sell cosmetics.
- Welcome gift, episode price, comment coins, and the ad placeholder: section 6.3. The welcome popup is Hebrew. The rest of the UI is English and left-to-right.
- Episode comments: a sheet over the playing video, top and newest, reply one level, report, block, and a profanity filter. Seed comments plus the viewer's own comments stay on the device. Posting shows "Comment posted." It does not say that coins were added (section 6.3).
- Companion: section 6.13. A floating button on Home, Library, and Profile opens it. It does not sit on For You or on the full-screen player. The Looks route is a placeholder, not a shop.
- Onboarding: age gate, then the welcome popup for a new viewer, then For You. There is no sound design, no leaderboard, no mini-game, no gift to another viewer, and no mood or care meter on the companion. A success haptic plays only with the check-in and mission toasts.
- Data: with no API URL, progress, saves, likes, paid coins, bonus coins, the companion, and the figure stay on the device. With an API URL, the server ledger holds paid coins, bonus coins, unlocks, check-ins, missions, and the welcome and comment grants. The chat transcript stays on the device. There is no points balance.

The earn loop grants bonus coins (section 6.3). Paid coins are spent first. Bonus coins expire. There is no points balance. The amounts אחראית גיימיפיקציה will set are in `lib/rewards.ts`.

Client-side search and categories (section 6.7) are in place.

**Still not connected:** real Sign in with Apple or Google, RevenueCat purchases, an ad network (the 25-second countdown is a placeholder), install attribution, admin, and push. Search runs on the bundled catalog. Client-side search over the catalog from the API is enough for the launch catalog, so server-side search is later. The taste quiz grants nothing. The skin shop is not a screen. The promises on dramalama.tv are not in the app: a season vote, a shared community, collectibles, referral rewards, and playback that matches "free to watch" (section 6.14). The three series named on the site are in the catalog. Their public synopses are not.

## 6. Scope

Subsections marked **MVP** are in the first release. Subsections marked **Post-MVP** are kept so that work is not lost; they are not in the first release. Items marked **Open** are not decided.

The launch catalog is about 20 series (Daniel's estimate from the team meeting on 2026-11-10, and it could be fewer). **Open:** launch with the first 10 episodes of each series and continue only the series that perform. That proposal is not decided.

**Open (2026-12-06):** dramalama.tv says the most-voted stories get the next season (section 6.14). The drop-off proposal in the previous paragraph is a separate open question.

Content is produced in-house. The production pipeline is owned by Daniel and Ella, not by the app team.

### 6.1 Catalog and backend (MVP)

- Series, seasons (optional), episodes, genres, tags, badges, and rankings served from an API instead of `data/catalog.ts`.
- Each series has: title, synopsis, poster (2:3), banner (16:9 or 4:5), genre, tags, rating, total episodes, and a free episode count. Every locked episode costs 10 coins (section 6.3). The server does not read a per-series price when it charges.
- Episodes stream as HLS with multiple bitrates, through Mux, with signed, expiring URLs.
- Home rows are configured from the admin: hero, trending, new, genre rows, and editorial collections.
- Asset provenance is stored for each generated asset (section 6.5).

### 6.2 Accounts (MVP)

- Guest mode by default: a device account is created silently so viewers can watch free episodes immediately.
- Sign in with Apple and Google to upgrade a guest account without losing progress, coins, or purchases. Email sign-in stays in the integration (Better Auth, still to confirm in ARCHITECTURE.md). Account linking keeps the guest's progress, coins, and purchases.
- Server-side sync of watch progress, saved list, likes, coin balance, and entitlements across devices.
- Account deletion from inside the app (required by the App Store).

### 6.3 Monetization

**Decided (2026-12-06).** The free card means a free start. The line on dramalama.tv is "Hooked in 60 seconds. Start any series free." A viewer can start any series without paying. That is not a promise that every later episode is free.

Ads play for a viewer who has no VIP. A subscriber does not get those ads.

Exclusive scenes play only with VIP. A viewer without VIP does not get them. Which scenes are exclusive is not marked in the catalog yet. The companion stays free (section 6.13). The alt text that lists "create your companion" under VIP does not change that.

**Prototype, still in the app.** The bullets below are what the build does today. Episode 1 is free. A later episode costs 10 coins or VIP. There is no exclusive-scene flag, and the only ad is the 25-second countdown on the paywall. Do not add new coin sinks on top of this.

**For אחראית גיימיפיקציה, 2026-12-07.** The free start, the ads, and the exclusive scenes are decided. These are still open:

- After the free start, a normal episode. The prototype charges 10 coins. She has not said that a normal episode stays on coins, and she has not said it plays with ads only. Exclusive scenes are the part that needs VIP.
- If a normal episode no longer costs coins, coins have nothing to buy. Then the welcome gift, the comment grant, check-in, missions, the rewarded-ad grant, and coin packs have to change or go. If coins stay, she names what they buy.
- Which scenes are exclusive, and how the catalog marks one. Engineering can gate a marked scene once that mark exists.
- The companion stays free. Confirm she agrees. Engineering does not paywall the chat from the image alt text.
- The reward for 10 friends. The page says it is revealed soon and does not name it. No grant is built until she names it.
- Collectible rules. The page says three things at once: the block is VIP, Founding Fan #001 comes from joining the waitlist, and the other three are earned by watching, voting, and inviting friends. She picks who receives each one, whether one drops on every plot twist, and what counts as a plot twist. #001 has to be grantable to a waitlist email after launch.
- The free week of VIP: when it starts, whether it stacks, and that it includes ad-free playback plus exclusive scenes.

- **Free episodes:** the first N episodes of each series are free, set per series. In the current catalog N is 1. The database default, if a series does not set it, is 5. The decided free start is this first stretch. It is not the whole series.
- **Coins:** this is the currency that opens a locked episode. The episode does not play until it is unlocked. One unlock is permanent for that episode on the account. Two balances pay the same price. Paid coins come from coin packs. Bonus coins come from the welcome gift, the first comment on a series, check-in, missions, finishing an episode, and rewarded ads. Coin packs are sold as consumable in-app purchases. The live store is not connected: with an API, the paywall says the receipt has to reach the server before coins or VIP change. There is no points balance in this economy.
- **Price:** every locked episode costs 10 coins. The paywall, the lock card, and the server deduction all use 10. An unlock spends paid coins first, and spends bonus coins when paid coins are short. In the current catalog the first episode of each series is free (`freeEpisodeCount` is 1 on each series). The database default for a series that does not set a free count is 5. The price does not vary by series.
- **Bonus expiry:** bonus coins expire. The wallet shows the expiry. The current length is 30 days (`lib/rewards.ts`). ShortMax's terms say a bonus has an expiration date and point to the wallet. They do not publish the length. Welcome coins and comment coins are bonus coins and follow the same expiry.
- **Welcome coins:** a new account receives 50 bonus coins once. The popup says `היי, ברוך הבא! זכית ב-50 מטבעות` and the button says `קדימה`. It is not limited to organic installs. Existing accounts are not gifted again: the server writes the grant only when the account is created, under one idempotency key, and a wallet already saved on the device without a welcome flag is treated as already welcomed. Dismissing the popup does not remove the coins. The wallet history line is "Welcome gift" on the server and "Welcome coins" on the device when there is no API.
- **Comment coins:** the first time the viewer posts on a series (a comment or a reply), the app grants 5 bonus coins, once per series, for at most 10 series (50 coins). A repeat post on the same series grants nothing. The cap is internal. Nothing in the UI explains this grant. There is no 0/10 counter and no toast that says coins were added. The only toast is "Comment posted." The balance changes, and the wallet history can show a line titled "Comment". The Profile card titled "Earn coins" is the daily loop in section 6.12. It is not an explanation of this rule.
- **After the earned coins run out:** the next locked episode still shows the 10-coin button, dimmed. The sheet says a rewarded ad adds bonus coins and a subscription opens every episode (`פרסומת מוסיפה מטבעות בונוס. מנוי פותח את כל הפרקים`). Coin packs stay on the sheet when the balance is short. They do not grant coins until a real receipt exists.
- **VIP subscription:** weekly, monthly, and yearly plans on the paywall and in the store. While VIP is active, every episode in the prototype plays and the ad is not required. Decided (2026-12-06): ads are for a viewer without VIP, and exclusive scenes are for a viewer with VIP. The current ad is a countdown, so there is no ad to remove, and no scene is marked exclusive. The store charge is not connected.
- **Rewarded ad:** a completed rewarded ad adds bonus coins and does not unlock the episode. The viewer spends coins, or uses VIP, to play it. A daily cap limits how many ad grants a viewer receives. At the cap, the ad action is unavailable until the next local day. The viewer taps `צפו בפרסומת · 25 שניות`. A countdown runs for 25 seconds. It cannot be skipped, and the sheet cannot be dismissed while it runs. At 0, bonus coins are added and the episode stays locked. The current grant is 10 coins, and the current cap is 5 ads per local day (`lib/rewards.ts`). There is no ad network and no ad-ops owner. The countdown is meant to be replaced later by a real rewarded ad. AppLovin MAX remains the planned mediation. It is not integrated.
- **Paywall moment:** when auto-advance reaches a locked episode, or the viewer taps a locked episode, a bottom sheet offers 10 coins, VIP, or a rewarded ad. The ad adds bonus coins and does not unlock the episode. Locked tiles show a lock icon in the episode grid.
- **Auto-unlock setting:** if it is on and the balance is at least 10, moving onto the next locked episode spends the coins without opening the sheet.
- All digital purchases are planned through Apple App Store and Google Play billing, via RevenueCat. Receipts would be validated server-side, and entitlements granted by the server. That path is not live. A first completed coin-pack purchase on the server adds that product's first-purchase bonus. Sample packs in the app are 100, 300 (+30), 700 (+120), and 1,500 (+400) coins, and the device demo uses a 50-coin first-purchase bonus constant. Those pack numbers are sample prices, not a live catalog.
- Restore purchases is on the settings screen. It cannot restore a store purchase until billing is connected.
- **Wallet:** the wallet shows paid coins, bonus coins, the bonus expiry, VIP status, and history that includes pack purchases, welcome and comment grants, check-in, missions, ad grants, and unlocks.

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

**Post-MVP:** a check-in reminder push, and promotional campaigns sent from the admin with segmenting (all, payers, lapsed). The check-in itself is already on Profile (section 6.12). The settings screen has a notifications switch. No push is sent.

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

- The comment button with a count is on the action rail in For You and the player (section 6.11).

### 6.9 Profile tab (MVP)

A fourth tab, after Home, For You, and Library.

- **My wallet:** paid coins, bonus coins, bonus expiry, VIP status and renewal date, and coin history (section 6.3).
- **Store:** coin packs and VIP plans. The store does not sell cosmetics. First-purchase bonus copy appears on the paywall when the device has not recorded a purchase.
- **Customer ID:** a short, human-readable ID shown in the profile with a copy button, used when a viewer contacts support.
- **Your friend:** the companion, with the saved colors and the name, and a second row that opens the same screen (section 6.13).
- **Daily loop:** a card titled "Earn coins" with check-in and three missions. The rewards are bonus coins (section 6.3).
- **Edit details:** name, email, avatar color, and linked sign-in methods (Apple, Google, and email). Guests see a prompt to create an account. The account photo is a color and a letter, not a camera photo.
- **Settings:** auto-unlock with coins, notifications (including the off switch), English captions, language, mature-content filter, privacy and data consent, restore purchases, sign out, and delete account.
- **Support:** FAQ, terms, and privacy policy. The FAQ says coins come from the welcome gift and coin packs. It does not mention the comment grant.
- **Looks:** opens a screen that says cosmetic looks are not part of this version, and sends her back to the companion.
- **My preferences:** the taste quiz is on this screen today. Finishing it grants no coins and no points (section 6.10).

She can ask the companion about a billing or playback problem. The local fallback will quote her coin balance. It does not open a support case. FAQ, terms, and the privacy policy stay on Support.

### 6.10 Personalization and data (Post-MVP)

- **Taste profile:** built per viewer from the taste quiz, likes, saves, completed series, drop-off points, searches, and the tags of watched series. It updates continuously as the viewer watches.
- **Taste quiz:** a short, skippable quiz (about 5 questions, with posters and tropes to pick from). It is offered after the first episode finishes and is available any time from Profile. The quiz in the app grants no coins and no points.
- **Home:** a "Recommended for you" row based on the taste profile, and other rows reordered by relevance. New viewers without history get trending content until there is enough signal.
- **Search:** text match stays the main ranking signal, with a taste boost that lifts series matching the viewer's profile. The empty state adds "Because you liked ..." suggestions. Tag chips themselves are MVP and run on the device (section 6.7).
- **Data collection:** quiz events and the taste profile are Post-MVP. Viewing events, including `episode_drop`, are collected in the MVP for the production loop (section 10). Feeding those events into a taste profile is Post-MVP. Collection follows the consent rules in section 11.

### 6.11 Episode comments

The comment sheet is in the app. Comments are not stored on the server.

**In the app**

- A comment button with a count in the right-side action rail in both For You and the player.
- A bottom sheet over the playing video: comment list (top and newest), a composer, like, reply (one level), report, and block.
- Seed comments ship with the episode. The viewer's own comments stay on the device. The series page can show a total that includes those.
- A guest display name is enough. A profanity filter runs before posting. A blocked word shows "Please keep it friendly. This comment contains blocked words."
- A successful post shows "Comment posted." The first post on a series can add 5 coins with no extra message (section 6.3). Liking a comment does not grant coins or points.

**Not shipped**

- Comments stored on the server, and a count that is the same on every device.
- Moderation in the admin: a report queue, hide or delete, and mute or ban. Report and block in the app only hide that comment or that author on this device. The report alert says a team reviews reports within 24 hours. No queue exists.
- The community dramalama.tv promises: fans talking to each other about the shows (section 6.14). The sheet in this section is the start of that, on one device.

### 6.12 Gamification and the skin economy

Coins that open an episode are section 6.3. This section is the daily return and looks. The daily loop grants bonus coins, and those coins open episodes. The chat is never paywalled. There is no points balance in that loop.

**In the app**

Profile shows a card titled "Earn coins". The button and the missions on that card grant bonus coins. אחראית גיימיפיקציה sets the amounts in `lib/rewards.ts`. The current amounts are below.

- **Check-in:** once per local calendar day. The button says `Check in · +10 coins`, then `Checked in today`. The grant is 10 bonus coins. If the streak day is a multiple of 7, it adds 50 bonus coins on top (60 that day). The streak is 1 on the first day, and it continues only when yesterday was also a check-in. Otherwise it starts again at 1. If the last check-in was before yesterday, the profile treats the streak as 0 until the next check-in. A toast and a success haptic show `Streak day N · +coins`, or `Week complete · day N · +coins` on a bonus day.
- **Missions:** three goals, reset by the local day, claimed by hand. Each claim shows a toast `Claimed · title · +coins` and the same haptic. The goals are "Show up today" (check in, 15 bonus coins), "Drop a comment" (one comment today, 15 bonus coins), and "Sample 2 series today" (watch progress on two series today, 20 bonus coins). Claiming does not check the goal on the server. The server grants the bonus coins for a known mission id, once per day.
- **Finish an episode:** 8 bonus coins, once per episode, with no toast. The wallet history shows the line.
- Like and share do not grant coins. The first post on a series still grants the comment coins in section 6.3.

Points and the streak are stored on the device, and on the server ledger and check-in table when the API is on.

**Not shipped**

אחראית גיימיפיקציה still owns a cosmetic shop, real-money looks, and the coin amounts for check-in, missions, finishing an episode, and the rewarded ad. The Looks screen tells the viewer that cosmetics are not part of this version and that nothing there is for sale. She can still shape the figure in the creator (section 6.13). That creator is not a purchase. The daily loop does not mint points for a future shop.

The API has a look catalog priced in points (10 to 35 per look), and routes to buy, equip, and unequip. No screen calls buy or equip. Those point prices are leftover from the retired points balance. Owned looks, if any exist on the account, can be applied to the figure when the inventory loads. There is no real-money cosmetic product. The store rejects a points product from the billing webhook.

There is no streak badge on Profile beyond the toast, no leaderboard, no mini-game, and no gift sent to another viewer.

### 6.13 Companion

The companion is a primary pillar. She is one friend. The viewer shapes the figure and talks to it. Suggesting a series can happen inside that friendship. It is not the job, and it is not sold. This does not wait on a skin shop (section 6.12). The Looks route is a placeholder.

**Open (2026-12-06):** the dramalama.tv feature image alt text lists "create your companion" as a VIP perk that is coming soon. Exclusive scenes in that same line are decided: they play only with VIP (section 6.3). The visible card does not name the companion. It says a further VIP perk is revealed at launch. This section still keeps the chat free.

**Who it is**

- Her closest friend in the app. She can talk, vent, ask for advice, and consult.
- The voice speaks to her directly, warm and plain. The primary audience is women (section 4). The companion is not a widget, a narrator, or a help desk. There is no mood, hunger, or care meter. The reason to return is the same friend, the figure, and the thread.
- One stable personality. The default name is Lama. She can rename it, up to 18 characters. The name and the figure stay together. Changing the look does not start a new companion and does not wipe the chat.
- It remembers her on the device: her name, the name she gave it, a short description of the look, and the conversation (the last 80 messages). Memory is not a copy of the wallet. The server does not store the transcript.
- Boundaries. It stays a friend. It does not sexualize the relationship, does not give medical, legal, or financial orders, and refuses requests to harm someone. If she is in crisis, the reply points her to local emergency help, and the local fallback also names 988. It never spends coins or changes a setting. It does not pretend to be a human agent. The chat is never paywalled.

**Talking**

- The chat continues across visits. History is kept on the device.
- Quick replies on the screen: "How are you?", "I need to vent", "Can I ask your advice?", "What should I watch?".
- The empty thread opens with a greeting that uses her name when she has one, and says the companion is a friend, not a menu. It does not open with a series recommendation.
- If she asks what to watch, the reply can include 1–3 series as cards she can open. The local fallback only does that when she asks. The server model is told to do the same, and only from the catalog.
- If she asks about coins, a lock, or a charge, the local fallback tells her the coin balance and whether VIP is on, and says it will not spend the coins. A human handoff is not built. The fallback can say it will pass the customer ID to a person. Nothing is filed. FAQ, terms, and the privacy policy stay on Support.
- While a reply is in flight, the figure on the companion screen is marked as talking, and the header says "typing...".

**How it is built**

- The app is the chat. It sends the recent messages, the short memory, and account facts (customer ID, coins, points, VIP, watched series) to `POST /companion/messages` when an API URL is set.
- The API does not store the transcript. It calls an OpenAI-compatible LLM when `COMPANION_LLM_API_KEY`, `COMPANION_LLM_BASE_URL`, and `COMPANION_LLM_MODEL` are set, and returns the reply. The key stays on the server. If those are missing, or the call fails, a local fallback answers, so the screen works offline. The fallback is not the shipped voice.
- The model does not call purchases or unlocks.

**The figure**

A character creator, in the spirit of The Sims, for this one companion. The look is saved on the device only. It is not written to the account.

- Name.
- Body: gender presentation, and sliders for height, shoulders, waist, and hips. The look model also stores muscle, body fat, neck, and head size.
- Face: shape, brows, nose, eyes, eye color, lips, and a smile control.
- Skin tone, hair style, hair color.
- Outfit (tee, hoodie, dress, jacket, formal), outfit color, and glasses or sunglasses.

The 3D figure beside the chat uses the saved look. The floating button is a small face in the saved skin, hair, and eye color. Profile shows swatches for skin, hair, and outfit, plus the hair style and accessory.

**Where it appears**

- The companion screen shows the figure she shaped and the chat. Shape opens the creator.
- A floating button on Home, Library, and Profile opens the same companion. It pulses. It is not on For You and it does not cover the full-screen player.
- Profile has a "Your friend" card and a menu row with the same destination.
- Chat, advice, and the friendship do not require a purchase.

### 6.14 Public promises on dramalama.tv

Recorded on 2026-12-06 from https://dramalama.tv/, including the page copy, the show cards, the collectible grid, the referral steps, the feature image, that image's alt text, and the privacy policy dated the same day. The page title is "Early Access | Vertical Dramas Made for Women." The app is marked coming soon on the App Store and on Google Play.

Nothing in this section is in the app unless the paragraph says it is. The waitlist forms themselves are live on the site. They are not app screens.

**Positioning**

- "Made for women, by women."
- "Your vote writes the next season."
- "Bingeable vertical dramas, free to watch. Vote with the community to keep the story going and bring more seasons to life."
- Section headline: "Don't just watch. Step inside." The cards under it are free to watch, vote, community, collectibles, and a VIP perk the page has not named.
- "We're founded and led by women. We make the dramas we always wanted to binge: heroines who win, and a community that decides what happens next."
- "Written, produced and run by women, for women."
- "Heroines who win. No damsels in distress. She always gets the last word."
- "You call the shots. The community votes, and we film what happens next."

**Free to watch**

The site marks this free.

- "Free to watch."
- "Hooked in 60 seconds. Start any series free." The hook landing inside the first minute is separate from the 2-second first-frame goal (section 3).
- The three named shows are badged "FREE TO WATCH."
- The waitlist line "Free to watch · No spam · Unsubscribe anytime" mixes playback with email consent. The spam and unsubscribe lines are the waitlist, not the player.

**Decided (2026-12-06).** "Free to watch" on this card is a free start. A viewer starts any series without paying. Later episodes are not promised free. Ads play for a viewer without VIP. Exclusive scenes play only with VIP (section 6.3). The app still locks a later episode at 10 coins. That coin gate is the prototype, and it is still open for אחראית גיימיפיקציה on 2026-12-07.

**Vote on the story**

The site marks this free. The round on the page is labeled "VOTE · THIS ROUND IS OPEN."

- "Vote on the story. You decide what happens next and who gets season 2."
- "Pick the series you want continued. The most-voted stories get the next season. Have a different idea? Submit it!"
- Choices: The $10,000 Bet, Stolen by the Outlaw Elf, Better Than Him, or "I have a different idea," with an optional pitch.
- Consent on that form: "I accept the Privacy Policy and DramaLama may use any story idea I share."
- Series 4 is "COMING SOON": "Your vote decides. A brand-new series is on the way. Join early access to be first to watch it."

The vote form is on dramalama.tv. The app has no vote. Section 2 still says drop-off data decides which series continue. **Open:** the vote replaces that loop, the vote is only a pre-launch poll, or both signals are used. A pitch is an idea the team may use. It is not an in-app creator upload (section 3).

**Community**

The site marks this free.

- "Join the community. Ship it. Spill it. Scream about it with other fans."

The on-device comment sheet is not that community (section 6.11). **Open:** server comments are enough, or fans also need a separate place to talk. Social profiles, following, and direct messages stay non-goals (section 3) unless this community needs them.

**Collectibles**

The site labels the block "COLLECTIBLES · COMING SOON" and marks the feature VIP.

- "Collect every moment."
- "Earn collectibles as you watch, vote and bring friends."
- "Collect one for every plot twist, from every series."
- The Founding Fan badge #001 goes only to people who join before launch. "Once the app launches, it's gone for good." The card says "LIMITED · PRE-LAUNCH ONLY."

| # | Name | How it is earned | State on the site |
| --- | --- | --- | --- |
| 001 | Founding Fan | Join the waitlist. "Yours when you join the waitlist." | Offered now, pre-launch only |
| 002 | Series Heroine | Earn by watching | Locked |
| 003 | The Big Twist | Earn by voting | Locked |
| 004 | Inner Circle | Earn by inviting friends | Locked |

There is no collectible inventory, no badge on Profile, and no grant tied to a plot twist. These are not the cosmetic looks in section 6.12 and they are not coins. The privacy policy says the waitlist is used "to reserve your Founding Fan badge and any referral rewards." **Open:** whether a collectible is only a badge, and whether #001 has to appear in the app for waitlist accounts after launch.

**VIP perks the page has not named on the card**

- The visible card says "MORE VIP PERKS. SOMETHING BIG IS COMING. Revealed at launch. Waitlist members hear first."
- The image alt text says "VIP coming soon: create your companion, collectibles and exclusive scenes."

Collectibles are already marked VIP on the visible card. Exclusive scenes are for a viewer with VIP (section 6.3). "Create your companion" disagrees with section 6.13, which keeps the chat free and already includes the creator. **Open:** whether shaping the companion is a VIP perk. Engineering does not paywall the chat from this alt text. The unnamed card ("something big," revealed at launch) is still unnamed.

**Waitlist and referrals**

The site is the early-access list. Each signup form asks for a first name and an email, plus consent to DramaLama news and marketing emails and the Privacy Policy. The page is hosted on Carrd. Brevo stores the list and sends the email. Support is support@dramalama.tv. The privacy policy says those emails are a confirmation, updates, and a launch announcement, and that every email has an unsubscribe link.

- "Get in first. Bring friends, move up."
- "Subscribe for early access and claim your Founding Fan collectible. After you join, share your invite link: every friend who signs up moves you up the list."
- Share targets on the page: text message, Facebook, WhatsApp, and X.
- Step 1, Join, marked instant: Founding Fan badge #001, plus early access to the app.
- Step 2, 3 friends: "A free week of VIP when the app launches."
- Step 3, 10 friends: "A mystery reward for our biggest fans," marked "Revealed soon."

The app has no invite link, no waitlist rank, and no grant of a free VIP week. **Open:** the free week is a real VIP entitlement on the account that joined, counted from waitlist referrals, and the mystery reward stays unnamed until the site reveals it. Moving up the list is an order on the waitlist. Section 6.12 still has no leaderboard.

Follow links on the page (TikTok, Instagram, YouTube, Facebook) are for clips, behind-the-scenes, and new seasons. They are the public accounts. They are not an in-app feed. The line under them says the app is coming soon.

**Shows named on the site**

The public cards. The catalog blurbs do not match them yet. In the app the first title is "The Ten Thousand Dollar Bet," and the three synopses are still "Content-team preview." The site says episode 1 premieres in the app. Those episodes are already in the prototype.

| Title on the site | Label | Tropes | Synopsis on the site |
| --- | --- | --- | --- |
| The $10,000 Bet | Romantic thriller | Enemies to Lovers, Hidden Identity, Revenge | A fallen heiress hiding under a fake name steals back her family's codes, and gets caught by the heir of the dynasty that ruined her. |
| Stolen by the Outlaw Elf | Fantasy romance | Runaway Princess, Forced Proximity, Slow Burn | To escape a poisoned blood-bond wedding, an elf princess pays the outlaw hired to deliver her to smuggle her through the Wilds instead. |
| Better Than Him | K-drama romance | Love Triangle, Slow Burn, Campus Romance | A Paris culinary student keeps cleaning up her boyfriend's messes, until the composed top of the class quietly steps in. |
| Series 4 | Coming soon | Your vote decides | A brand-new series is on the way. Join early access to be first to watch it. |

**Age**

The site privacy policy, last updated 2026-12-06, says DramaLama is for people aged 16 and over, and that joining confirms the person is 16 or older. It also says the project is not yet a registered company. The app age gate uses the same age: 16 or older (sections 5 and 11). The site policy covers dramalama.tv and the waitlist.

**What the page does not describe**

Coins, coin packs, a paywall, a daily check-in, missions, and a companion that is free are in the prototype. The page does not describe them. Ads are also absent from the page. They are decided anyway: they play for a viewer without VIP (section 6.3). What happens to coins after the free start is the 2026-12-07 list in section 6.3.

## 7. Key flows

1. **First open:** a guest account is created silently. The age gate runs first. A new account then sees the welcome popup and receives 50 coins (section 6.3). That gift is not waiting on an attribution decision, and it is not limited to organic installs.
   - **From an ad (when attribution ships):** the app opens straight into the series and episode promoted in that ad (deferred deep link). Attribution is not connected yet.
   - **Today:** after the welcome popup, the app opens For You.
   - **Later:** after the first episode, the viewer can be offered the taste quiz (section 6.10). The quiz is already in the app and grants nothing.

```mermaid
flowchart TD
    install[Install and open] --> attr{Came from an ad?}
    attr -->|yes| deep["Open the episode promoted in the ad"]
    attr -->|no| feed[For You]
```

2. **Paywall (prototype):** the free start ends → paywall sheet → 10 coins or VIP → playback continues. The rewarded ad adds bonus coins, up to a daily cap, and does not unlock the episode (section 6.3). Ads in the product are for a viewer without VIP. Exclusive scenes need VIP. The coin price on a normal episode after the start is still the prototype.
3. **Return visit:** open the app → the companion is on Home, Library, and Profile → Continue watching resumes at the saved second. Push reminders are specified in section 6.6 and are not sent yet. Check-in is a manual button on Profile.
4. **Upgrade account (MVP):** prompt after first purchase or on a second device → sign in with Apple, Google, or email → everything syncs. Store sign-in is not connected yet. With an API, linking an account is the path that keeps the guest wallet.
5. **Publish (MVP):** content editor uploads a series, records asset provenance, transcoding runs, the release is scheduled, and the series goes live.
6. **Taste quiz:** prompt after the first finished episode, or Profile → My preferences. It grants no coins.
7. **Daily loop:** Profile → the card titled "Earn coins" → check in, or claim a mission. The grant is bonus coins (section 6.3).
8. **Comment:** comment button in For You or the player → sheet over the playing video → post. The toast says the comment was posted. The first post on a series can add 5 coins with no toast (section 6.3).
10. **Skin shop (not shipped):** Looks says cosmetics are not in this version (section 6.12). The chat is never paywalled.
11. **Waitlist promises (not in the app):** join dramalama.tv → Founding Fan #001 and a place in line → share the invite link. Three friends is a free week of VIP at launch. Ten friends is a mystery reward. A vote on that page picks which series continues, or sends a story idea (section 6.14). None of this is an app screen yet.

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
- It offers 10 coins and VIP. The rewarded ad adds bonus coins, up to a daily cap, and does not unlock this episode.
- After a successful unlock, playback starts.
- If the payment fails or is cancelled, the sheet stays open with a clear message.
- When the balance is under 10, the coin button is dimmed and the copy points to an ad or a subscription.

**US-05 · Welcome coins for a new viewer**
As a new viewer, I want a few free coins, so that I can open more than the free episode before I pay or watch an ad.
- Granted once, when the account is created. Returning accounts are not gifted again. The gift is not limited to organic installs.
- A popup says `היי, ברוך הבא! זכית ב-50 מטבעות`. Dismissing it keeps the 50 coins.
- 50 coins is five locked episodes at 10 coins each, after the free episode in the current catalog.

**Profile (MVP, except where marked)**

**US-06 · Wallet in one place (MVP)**
As a viewer, I want to see my coins, VIP status, and history in one screen, so that I know what I have and what I spent.
- Profile → My wallet shows coin balance and VIP status with renewal date.
- Transaction history is sorted newest first and includes purchases and unlocks.

**US-07 · Customer ID for support (MVP)**
As a viewer with a problem, I want to copy my customer ID, so that support can find my account quickly.
- The customer ID is visible in Profile with a copy button.
- **Not built:** the same ID is not attached to a human case. The companion does not escalate (section 6.13).

**US-08 · Manage my account (MVP)**
As a viewer, I want to update my details and settings, so that the app works the way I want.
- I can edit name, email, and the profile color, and link Apple, Google, or email sign-in.
- Settings include auto-unlock, notifications (with an off switch), English captions, language, mature filter, data consent, restore purchases, sign out, and delete account.
- Account deletion works fully inside the app.

**Personalization (Post-MVP)**

**US-09 · Tell the app what I like (Post-MVP)**
As a viewer, I want to answer a short quiz about my taste, so that recommendations fit me from the start.
- The quiz has about 5 questions and can be skipped.
- It is offered after the first episode and available any time from Profile → My preferences.
- Answers can be edited later. Finishing the quiz grants no coins.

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

**Comments**

The sheet in US-13 is in the app, on this device. Server storage and moderation (US-14's queue, US-21) are not.

**US-13 · Comment without stopping the episode (Post-MVP)**
As a viewer, I want to comment on an episode while it plays, so that I can react to the cliffhanger in the moment.
- The comment sheet opens over the playing video.
- A new comment appears immediately after posting, and the count updates.
- Comments with profanity are blocked with a clear message.
- The first post on a series can add 5 coins. The app does not announce it (section 6.3).

**US-14 · Report an offensive comment (Post-MVP)**
As a viewer, I want to report an offensive comment, so that the community stays pleasant.
- Every comment has a report action.
- A reported comment is hidden for the reporter on this device. An admin queue is not built (section 6.11).
- I can also block the author, so I no longer see any of their comments.

**Gamification**

Check-in and missions are on Profile. The reward is bonus coins (section 6.3). The cosmetic shop is not a screen.

**US-15 · Daily check-in**
As a returning viewer, I want a reason to open the app, so that coming back feels rewarded.
- Profile has a check-in button, once per local day.
- It grants bonus coins. The current amount is 10, plus 50 when the streak day is a multiple of 7 (`lib/rewards.ts`). אחראית גיימיפיקציה sets the amounts.
- The streak continues only if yesterday was a check-in. Otherwise the next check-in starts at day 1.
- A toast and a success haptic show the day and the grant.

**US-16 · Missions**
As a viewer, I want goals beyond pressing play, so that there is more to come back for.
- Three daily missions: check in, post a comment, and watch two series today.
- A finished goal can be claimed once that day. The toast names the mission and the grant.
- Each claim grants bonus coins. The current amounts are 15, 15, and 20 (`lib/rewards.ts`). אחראית גיימיפיקציה sets them.

**US-17 · A look for the companion (not shipped as a shop)**
As a viewer, I want cosmetic looks for the friend I shaped, so that I can change how they appear.
- Shaping the figure is free and is US-18. The Looks screen says nothing is for sale.
- A shop is not in the app. The API has point prices and buy routes, and no screen uses them. Those prices are not the earn-loop currency (section 6.3).
- The chat does not require a purchase.

**Companion**

**US-18 · Talk to my companion**
As a viewer, I want to talk to my companion the way I talk to a close friend, so that I can vent, ask for advice, or check in.
- The companion screen shows the figure I shaped and the chat.
- I can set the name, body, face, skin, hair, and outfit. The look is saved on this device and shown beside the chat, on the floating button, and on Profile. It is not saved on the account.
- The conversation continues from the last visit.
- The companion uses my name and remembers what I have told it.
- I can talk without buying anything.
- If I ask what to watch, I get 1–3 series as tappable cards. The chat does not open with a recommendation.

**US-19 · Ask my companion when something is wrong**
As a viewer who already talks to my companion, I want to ask about a billing or playback problem, so that I do not have to start in a help desk.
- The reply call is sent with my coin balance, points, VIP flag, and customer ID.
- The local fallback can quote the coin balance and will not spend coins.
- It does not open a support case, and I am not notified of a human reply. That handoff is not built.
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

**Public promises from dramalama.tv (section 6.14)**

These stories are not in the app. They are not in the M0–M2 estimates (section 13). Where a story disagrees with an earlier decision, it stays Open.

**US-22 · Vote for the next season (Post-MVP, Open against section 2)**
As a viewer, I want my vote to decide which story gets season 2, so that the community films what happens next.
- I can vote for The $10,000 Bet, Stolen by the Outlaw Elf, Better Than Him, or a different idea.
- The most-voted stories get the next season.
- The current round is open. Series 4 stays coming soon until that vote decides it.
- The waitlist form on dramalama.tv already collects this vote. The app does not.
- Drop-off data still decides continuation until this Open item is decided (section 2).

**US-23 · Pitch a story idea (Post-MVP)**
As a viewer with a different idea, I want to submit it with my vote, so that the team can use it.
- The pitch is optional, on the same form as the vote.
- Submitting it accepts that DramaLama may use the idea.
- The pitch is not an upload into the app, and it does not create a series by itself (section 3).

**US-24 · Talk with other fans (Post-MVP)**
As a viewer, I want to talk about a show with other fans, so that I am not only leaving a comment on my own device.
- The public line is "Ship it. Spill it. Scream about it with other fans."
- The on-device comment sheet (section 6.11) is not this community.
- Whether server comments are enough is Open (section 6.14).

**US-25 · Earn collectibles (Post-MVP)**
As a viewer, I want a collectible for the moments I watch, vote, and share, so that the shows leave me something after the episode ends.
- One collectible for every plot twist, from every series.
- #001 Founding Fan is only for people who join the waitlist before launch. After launch it is gone.
- #002 Series Heroine is earned by watching.
- #003 The Big Twist is earned by voting.
- #004 Inner Circle is earned by inviting friends.
- The site marks this VIP and coming soon. There is no inventory in the app. These are not coins and not the looks in section 6.12.

**US-26 · Move up by bringing friends (Post-MVP)**
As someone on the waitlist, I want each friend who joins to move me up, so that I get in sooner and earn the published rewards.
- After I join, I get an invite link. Share targets on the site are text message, Facebook, WhatsApp, and X.
- Joining grants Founding Fan #001 and early access. The site marks that step instant.
- 3 friends grant a free week of VIP when the app launches.
- 10 friends grant a mystery reward. The site says that reward is revealed soon.
- The app has no invite link and no place to grant the free week. Moving up is an order on the waitlist, not a leaderboard (section 6.12).

**US-27 · Start a series free**
As a viewer who came from dramalama.tv, I want to start any series free, so that the app matches the card.
- The card says "Hooked in 60 seconds. Start any series free."
- The free start is the opening of a series. It is not a promise that every later episode is free (section 6.3).
- Ads play when I have no VIP. Exclusive scenes play only when I do.
- The app still charges 10 coins after episode 1. That charge is the prototype. Whether it stays is for אחראית גיימיפיקציה on 2026-12-07.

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
- **2a. No attribution found, or attribution is not connected:** the app opens For You. A new account still receives the welcome coins (US-05) before that, whether or not an ad was involved.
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
1. The paywall sheet opens with the price of 10 coins, the viewer's coin balance, VIP plans, and the 25-second ad placeholder.
2. The viewer chooses to unlock with coins.
3. The balance is checked and 10 coins are deducted. Paid coins are spent first, then bonus coins. That episode is unlocked.
4. The screen shows "Unlocked" and playback starts.

Alternate flows:
- **2a. Not enough coins:** the coin button is dimmed. The sheet shows sample coin packs. A pack does not add coins until a store receipt is applied. The viewer can still use the ad placeholder or VIP.
- **2b. VIP:** the viewer chooses a weekly, monthly, or yearly plan. After a real subscription is active, all episodes unlock. The store charge is not connected, so the button does not grant VIP by itself when the API is on. With no API, the demo purchase grants VIP on the device.
- **2c. Rewarded ad:** the viewer waits 25 seconds. The countdown cannot be skipped. A completed ad adds bonus coins and does not unlock the episode. A daily cap blocks further ad grants until the next local day. The current grant is 10 coins, and the current cap is 5 ads per local day (`lib/rewards.ts`). There is no ad network and no ad-ops owner.
- **2d. Auto-unlock is on:** steps 1–2 are skipped when the balance is at least 10.
- **3a. The unlock fails:** the sheet stays open with a message, and nothing is charged.

Postconditions: that episode is unlocked when coins or VIP pay for it. With an API, the entitlement is on the account. `unlock_coins` or `subscription_start` is the event to send for those paths. A rewarded ad adds bonus coins and does not unlock the episode.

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

Postconditions: the taste profile is updated. The quiz grants no coins. `quiz_complete` is the event to send.

**UC-4 · Spend time with the companion**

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
- **2c. She asks about a locked episode or a charge:** the local fallback quotes the coin balance and will not spend coins. It may say a person will look. No case is created.
- **2d. The request is unsafe:** the companion refuses, stays kind, and does not leave the friendship.
- **3a. No API URL, the model is not configured, or the reply call fails:** the reply comes from the local fallback and the history stays on the device.

Postconditions: the conversation and the look are saved on the device. A human handoff event is not sent, because the handoff does not run.

**UC-5 · Skin shop (not shipped)**

Looks says cosmetics are not part of this version. Check-in and missions are US-15 and US-16, and they do not sell a look. The API can price a look in points. No screen buys one. Those prices are not the earn-loop currency (section 6.3). Real-money cosmetics are not in the app. The chat is never part of a sale.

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
| Viewers with a 3+ day check-in streak (of weekly actives) | ≥ 20%. The streak is consecutive local days, and it breaks if a day is missed (section 6.12). |
| Companion sessions per daily active user | ≥ 0.3 |
| Viewers who message the companion and return to the same chat within 7 days | ≥ 25% |

Vote participation, collectibles earned, and referral rewards have no target until section 6.14 is scheduled.

The targets are initial guesses, to be revisited after the first 4 weeks of data.

## 10. Analytics events

**MVP:** `app_open`, `feed_view`, `series_view`, `episode_start`, `episode_complete`, `episode_drop` (with second), `paywall_view`, `unlock_coins`, `ad_reward`, `purchase_start`, `purchase_success`, `subscription_start`, `subscription_renew`, `subscription_cancel`, `search`, `push_open`, `save`, `like`, `share`, `install_attributed` (with campaign and target episode), `store_view`.

`episode_drop` is the drop-off data the production loop uses to decide which series continue (section 2).

**Post-MVP:** `quiz_complete`, `preferences_update`, `comment_post`, `comment_like`, `comment_report`, `points_earn` (with source), `points_spend`, `mission_complete`, `checkin`, `companion_open`, `companion_message`, `support_escalation`, `season_vote` (with the series or "other"), `story_pitch`, `collectible_earned` (with the collectible id and the source: waitlist, watch, vote, or invite), `referral_joined` (with the inviter), `referral_reward` (with the reward: free VIP week, or the mystery reward once it is named). The vote, collectible, and referral events belong to section 6.14. The waitlist form on dramalama.tv is not one of these events until that vote or referral is stored with an account.

Attribution events are defined together with the UA owner, who decides which in-app events must be sent (section 6.4). Tal owns accuracy: no duplicate purchases, the revenue definition (net or gross of store fees, still to be agreed), and refunds reversed. Product analytics for the MVP events above go to PostHog.

## 11. Non-functional requirements

- Platforms: iOS 17+ and Android 10+. Web is not a launch target.
- Content protection: signed, expiring HLS URLs. DRM (FairPlay and Widevine) only if a future distribution partner requires it.
- Performance: 60 fps scrolling in the feed, a capped number of active video players, and the first frame within 2 seconds at p75. Measure the cold-start and database latency of playback early; that request sits on this path (ARCHITECTURE.md).
- Accessibility: Dynamic Type, screen reader labels on all controls, captions.
- Localization-ready UI strings. The welcome popup is Hebrew. The rest of the UI is English and left-to-right, with RTL support kept for later.
- Privacy: GDPR and CCPA consent, a consent screen (Google UMP) for GDPR regions, App Tracking Transparency on iOS before any ad tracking, and an age gate of 16+. Install attribution respects App Tracking Transparency.

**Post-MVP:**

- Personalization data: viewers can see and reset their taste profile, and opt out of personalized recommendations in settings.
- Comments: report, block, and moderation tools are required by App Store and Google Play rules for user-generated content. Reported comments are reviewed within 24 hours.
- Companion: the conversation stays on the device. Each reply to the API includes the recent messages, the short memory, and the account facts that were on the device (customer ID, coins, points, VIP, watched series), not only when she asked about a purchase. The provider is our API calling an LLM when the server key is set, and the key stays on the server. The companion never spends coins. The chat is never paywalled. A human handoff is not built.

## 12. Legal

- Rights in the AI-generated content: who owns the series, the episodes, and the other generated assets.
- Commercial-use terms of each AI tool used in the pipeline, matched to the provenance record (tool, model version, plan or terms, and when).
- IP assignment to the company from every contributor.
- Company registration is a prerequisite (with the other company setup in ARCHITECTURE.md, Dependencies and prerequisites). It is not an engineering task.
- Terms of service, privacy policy, a subscription terms screen, and an auto-renew disclosure per App Store rules.
- Content ratings per series, with a mature-content filter.
- The dramalama.tv privacy policy, last updated 2026-12-06, covers the site and the waitlist. It says the project is not yet a registered company, the audience is 16 and over, a story idea submitted with a vote may be used, and the waitlist reserves the Founding Fan badge and referral rewards. The list is stored in Brevo. The page is hosted on Carrd. The app uses the same age: 16 or older (sections 6.14 and 11).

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

**Already in the app, ahead of this table.** The month estimates below are the 2026-11-11 plan and were not rebuilt. The companion, the 50-coin welcome gift, the 10-coin episode price, the silent comment-coin grant, the 25-second ad placeholder, daily check-in, and the three missions are in the app now (sections 6.3, 6.12, and 6.13). Real store billing, an ad network, push, and a cosmetic shop are not.

**Still later** (not in the phases above):

- A server comment store and moderation. The on-device comment sheet is already in the app.
- A cosmetic shop and real-money looks (section 6.12). Check-in and missions are already in the app. Their reward is bonus coins.
- Taste-profile discovery as the way Home is ordered. The quiz screen exists and grants nothing.
- Server-side search.
- Licensing, territories, and license windows.
- Admin marketing push campaigns.
- The promises on dramalama.tv (section 6.14): an in-app season vote, a shared fan community beyond the on-device comment sheet, collectibles, waitlist referral rewards, and a catalog flag for exclusive scenes. The free start is decided (section 6.3). The month estimates were not rebuilt around any of this. The vote form on the site is already live. It is not an app screen. The coin gate on a later episode stays in the build until אחראית גיימיפיקציה says whether it stays.

Prerequisites that are not engineering tasks (company registration, bank account, developer accounts, paid-apps agreements, domain and website) are listed in ARCHITECTURE.md, Dependencies and prerequisites. Ad networks usually approve only live apps, so ad revenue can only be measured after a real ad network replaces the 25-second placeholder. There is no ad-ops owner yet.

The welcome gift is in the app for every new account. It is not waiting on an organic-only decision.

## Appendix A. Glossary

| Term | Meaning |
| --- | --- |
| Series | A short drama made of 20–100 vertical episodes. |
| Episode | A single 1–3 minute part of a series. |
| Free episodes | The free start of a series (section 6.3, decided 2026-12-06). The card says "Start any series free." In the prototype the first N episodes are free, set per series. The current catalog uses 1. The database default, if a series does not set it, is 5. This is not a free series. |
| Locked episode | An episode the prototype will not play until it is unlocked with 10 coins or VIP. A rewarded ad fills bonus coins. It does not unlock the episode by itself. Whether a normal episode after the free start stays locked is open for 2026-12-07. An exclusive scene stays behind VIP even if that coin lock goes. |
| Unlock | Granting a viewer permanent access to a locked episode. |
| Paywall | The bottom sheet that offers ways to unlock a locked episode. |
| Paid coins | Coins from a pack. An unlock spends these first. Packs are not charged yet. |
| Bonus coins | Earned coins. They pay the same 10-coin price after paid coins are short. They expire. Sources: welcome (50, once), first comment on a series (5, up to 10 series), check-in, missions, finishing an episode, and a capped rewarded ad. Current values in `lib/rewards.ts`, which אחראית גיימיפיקציה edits: check-in 10, plus 50 on every 7th streak day, missions 15 / 15 / 20, finish an episode 8, ad 10, daily ad cap 5, expiry 30 days. |
| Points | Retired as a viewer balance on 2026-12-04. Check-in, missions, finishing an episode, and rewarded ads grant bonus coins. |
| VIP | A weekly, monthly, or yearly subscription. Decided (2026-12-06): a viewer with VIP does not get the ads, and exclusive scenes play only for her. The live charge is not connected. The prototype also unlocks every episode while VIP is active. Collectibles are marked VIP on dramalama.tv. What else the subscription includes is for אחראית גיימיפיקציה on 2026-12-07 (section 6.3). |
| Rewarded ad | A 25-second countdown the viewer cannot skip. It grants bonus coins, up to a daily cap, and does not unlock the episode. Current values: 10 coins, 5 ads per local day (`lib/rewards.ts`). A real ad network is not integrated. There is no ad-ops owner. |
| Welcome coins | 50 bonus coins, once, when an account is created, with the popup `היי, ברוך הבא! זכית ב-50 מטבעות`. Existing accounts are not gifted again. Not limited to organic installs. |
| Auto-advance | Playing the next episode automatically when the current one ends. |
| Auto-unlock | A setting that spends coins on the next locked episode without asking. |
| For You | The vertical swipe feed that autoplays the first episode of different series. |
| Genre | A broad content type, such as Romance or Thriller. |
| Tag / trope | A specific story theme, such as CEO, revenge, or werewolf. Used for search and filtering. |
| Collection | An editorial group of series, such as "Hot now". Rule-based or hand-picked. |
| Taste profile | Post-MVP. What the app knows about a viewer's preferences, built from the quiz and their behavior. |
| Taste quiz | Post-MVP. A short questionnaire about the viewer's preferences. |
| Streak | Consecutive local days of check-in. It continues only if yesterday was a check-in. Day 7, 14, and so on add 50 bonus coins on top of the daily 10 (section 6.12). אחראית גיימיפיקציה sets the extra amount. |
| Daily check-in | The Profile button, once per local day. It grants bonus coins. The current amount is 10 (`lib/rewards.ts`). |
| Mission | One of three daily goals on the same Profile card: check in, comment, or sample two series. The claim grants bonus coins. The current amounts are 15, 15, and 20 (`lib/rewards.ts`). |
| Companion | A primary pillar. One friend in the app. She shapes the figure and talks to it. Suggesting a series is something the friend can do, not the product. The chat is never sold (section 6.13). |
| Create-A-Lama | The character creator for that companion: name, body, face, skin, hair, and outfit. Part of section 6.13, not a shop. Saved on the device only. |
| Skin | A cosmetic for that companion. The Looks screen says they are not in this version. The API has point prices. No screen sells one. The chat does not require one. |
| Gamification owner | אחראית גיימיפיקציה. She owns what is still open after the 2026-12-06 decisions: whether a normal episode after the free start still costs coins, which scenes are exclusive, collectible grant rules, and the unnamed referral reward (section 6.3, meeting 2026-12-07). Ads for non-subscribers and exclusive scenes for subscribers are already decided. She also still owns a future cosmetic shop, real-money looks, and the prototype coin amounts in `lib/rewards.ts`. No name is set. |
| Customer ID | A short, unique ID shown in Profile, used to identify the viewer in support. |
| Tier 1 support | Not built. The local companion fallback can say a person will look. No case is filed. |
| Escalation | Not built. There is no handoff from the companion to a human agent. |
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
| Founding Fan | Collectible #001. Only for people who join the dramalama.tv waitlist before the app launches. The site says it is gone after launch (section 6.14). |
| Series Heroine | Collectible #002. Earned by watching. Locked on the site. Not in the app. |
| The Big Twist | Collectible #003. Earned by voting. Locked on the site. Not in the app. |
| Inner Circle | Collectible #004. Earned by inviting friends. Locked on the site. Not in the app. |
| Season vote | A viewer's choice of which story gets the next season. Live as a form on dramalama.tv. Not in the app. Open against the drop-off loop (sections 2 and 6.14). |
| Referral reward | What the waitlist promises for invites. 3 friends: a free week of VIP at launch. 10 friends: a mystery reward, not yet named. Each signup through an invite link moves the inviter up the list. Not in the app. |
| Exclusive scenes | Scenes that play only with VIP (section 6.3, decided 2026-12-06). Named on the dramalama.tv feature-image alt text. None are marked in the catalog yet. Which scenes they are is for אחראית גיימיפיקציה. |
