import assert from 'node:assert/strict';
import { before, test } from 'node:test';

import { setCompanionCompletionForTests } from './lib/companionLlm';

process.env.DRAMALAMA_DB = 'pglite';
process.env.PGLITE_MEMORY = '1';
process.env.BETTER_AUTH_SECRET = 'test-secret-test-secret-test-secret';
process.env.BETTER_AUTH_URL = 'http://localhost:8787';
delete process.env.DATABASE_URL;
delete process.env.COMPANION_LLM_API_KEY;
delete process.env.COMPANION_LLM_BASE_URL;
delete process.env.COMPANION_LLM_MODEL;

const { app, prepareDatabase } = await import('./app');

before(async () => {
  await prepareDatabase({ migrate: true, seed: true });
});

function json(body: unknown, token?: string) {
  return {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  };
}

test('health reports the embedded database and missing vendors', async () => {
  const response = await app.request('/health');
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.database, 'pglite');
  assert.equal(body.productionDatabase, false);
  assert.equal(body.muxPlaybackConfigured, false);
  assert.equal(body.revenueCatConfigured, false);
  assert.equal(body.appleConfigured, false);
  assert.equal(body.companionLlmConfigured, false);
});

test('home is seeded from the demo catalog', async () => {
  const response = await app.request('/home');
  const body = await response.json();
  assert.equal(response.status, 200);
  const show = body.series.find((item: { id: string }) => item.id === 'ceo-contract');
  assert.ok(show);
  assert.equal(show.freeEpisodeCount, 5);
  assert.equal(show.episodes[0].videoUrl, '');
  assert.ok(body.rows.some((row: { type: string }) => row.type === 'hero'));
  assert.ok(body.popularSearches.includes('CEO'));
});

test('guest, free playback, locked episode, and coin unlock', async () => {
  const guestResponse = await app.request(
    '/auth/guest',
    json({ deviceId: 'device-test-001', platform: 'ios', appVersion: '1.0.0' }),
  );
  const guest = await guestResponse.json();
  assert.equal(guestResponse.status, 200);
  assert.equal(guest.user.isGuest, true);
  assert.match(guest.customerId, /^DL-/);
  const token = guest.token as string;

  const again = await app.request('/auth/guest', json({ deviceId: 'device-test-001', platform: 'ios' }));
  const same = await again.json();
  assert.equal(same.user.id, guest.user.id);

  const free = await app.request('/episodes/ceo-contract-1/playback', { headers: { authorization: `Bearer ${token}` } });
  const freeBody = await free.json();
  assert.equal(free.status, 200);
  assert.equal(freeBody.status, 'ready');
  assert.equal(freeBody.mode, 'dev-fallback');
  assert.equal(freeBody.production, false);
  assert.match(freeBody.url, /^https:\/\//);

  const locked = await app.request('/episodes/ceo-contract-6/playback', { headers: { authorization: `Bearer ${token}` } });
  const lockedBody = await locked.json();
  assert.equal(locked.status, 200);
  assert.equal(lockedBody.status, 'locked');
  assert.equal(lockedBody.coinPrice, 20);

  const denied = await app.request(
    '/episodes/ceo-contract-6/unlock',
    json({ method: 'coins', idempotencyKey: 'unlock-empty-1' }, token),
  );
  assert.equal(denied.status, 402);

  process.env.REVENUECAT_WEBHOOK_AUTHORIZATION = 'rc-test-secret';
  const unpaid = await app.request('/webhooks/revenuecat', json({ event: { type: 'NON_RENEWING_PURCHASE' } }));
  assert.equal(unpaid.status, 401);
  const paid = await app.request(
    '/webhooks/revenuecat',
    json(
      {
        event: {
          type: 'NON_RENEWING_PURCHASE',
          id: 'evt-1',
          app_user_id: guest.user.id,
          product_id: 'c100',
          transaction_id: 'tx-100',
          price: 1.99,
          currency: 'USD',
          store: 'APP_STORE',
        },
      },
      'rc-test-secret',
    ),
  );
  const paidBody = await paid.json();
  assert.equal(paid.status, 200);
  assert.equal(paidBody.applied, true);
  const duplicate = await app.request(
    '/webhooks/revenuecat',
    json(
      {
        event: {
          type: 'NON_RENEWING_PURCHASE',
          app_user_id: guest.user.id,
          product_id: 'c100',
          transaction_id: 'tx-100',
          store: 'APP_STORE',
        },
      },
      'rc-test-secret',
    ),
  );
  const duplicateBody = await duplicate.json();
  assert.equal(duplicateBody.duplicate, true);

  const wallet = await app.request('/me/wallet', { headers: { authorization: `Bearer ${token}` } });
  const walletBody = await wallet.json();
  assert.equal(walletBody.paidCoins, 100);
  assert.equal(walletBody.bonusCoins, 50);
  assert.equal(walletBody.coins, 150);
  assert.equal(walletBody.points, 0);

  const unlock = await app.request(
    '/episodes/ceo-contract-6/unlock',
    json({ method: 'coins', idempotencyKey: 'unlock-paid-1' }, token),
  );
  const unlockBody = await unlock.json();
  assert.equal(unlock.status, 200);
  assert.equal(unlockBody.charged, 20);
  assert.equal(unlockBody.bonusCoins, 30);
  assert.equal(unlockBody.paidCoins, 100);
  assert.equal(unlockBody.playback.status, 'ready');

  const replay = await app.request(
    '/episodes/ceo-contract-6/unlock',
    json({ method: 'coins', idempotencyKey: 'unlock-paid-1' }, token),
  );
  const replayBody = await replay.json();
  assert.equal(replay.status, 200);
  assert.equal(replayBody.charged, 0);
  assert.equal(replayBody.coins, 130);

  const progress = await app.request(
    '/me/progress',
    {
      method: 'PUT',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: JSON.stringify({ seriesId: 'ceo-contract', episodeId: 'ceo-contract-1', positionSec: 4.5 }),
    },
  );
  assert.equal(progress.status, 200);
  await app.request('/me/saves/ceo-contract', {
    method: 'PUT',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify({ saved: true }),
  });
  await app.request('/me/likes/ceo-contract-1', {
    method: 'PUT',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify({ liked: true }),
  });
  const saved = await app.request('/me/saves', { headers: { authorization: `Bearer ${token}` } });
  const liked = await app.request('/me/likes', { headers: { authorization: `Bearer ${token}` } });
  const progressList = await app.request('/me/progress', { headers: { authorization: `Bearer ${token}` } });
  assert.deepEqual((await saved.json()).seriesIds, ['ceo-contract']);
  assert.deepEqual((await liked.json()).episodeIds, ['ceo-contract-1']);
  assert.equal((await progressList.json()).entries[0].positionSec, 4.5);

  const link = await app.request('/auth/link', json({ provider: 'apple', idToken: 'not-a-real-token' }, token));
  const linkBody = await link.json();
  assert.equal(link.status, 501);
  assert.ok(linkBody.missing.includes('APPLE_CLIENT_ID'));

  const ad = await app.request('/ads/reward-ticket', json({ episodeId: 'ceo-contract-7' }, token));
  assert.equal(ad.status, 501);

  const removed = await app.request('/me', { method: 'DELETE', headers: { authorization: `Bearer ${token}` } });
  assert.equal(removed.status, 200);
  const closed = await app.request('/me/wallet', { headers: { authorization: `Bearer ${token}` } });
  assert.equal(closed.status, 401);
});

test('points are granted once and skins spend them', async () => {
  const guestResponse = await app.request('/auth/guest', json({ deviceId: 'device-skins-001', platform: 'ios' }));
  const guest = await guestResponse.json();
  assert.equal(guestResponse.status, 200);
  const token = guest.token as string;

  const checkin = await app.request('/me/checkin', json({}, token));
  const checkinBody = await checkin.json();
  assert.equal(checkin.status, 200);
  assert.equal(checkinBody.earned, 10);
  assert.equal(checkinBody.points, 10);
  assert.equal(checkinBody.streak, 1);

  const again = await app.request('/me/checkin', json({}, token));
  const againBody = await again.json();
  assert.equal(again.status, 200);
  assert.equal(againBody.earned, 0);
  assert.equal(againBody.points, 10);

  const mission = await app.request('/me/missions/checkin/claim', json({}, token));
  const missionBody = await mission.json();
  assert.equal(mission.status, 200);
  assert.equal(missionBody.earned, 15);
  assert.equal(missionBody.points, 25);
  const missionAgain = await app.request('/me/missions/checkin/claim', json({}, token));
  assert.equal((await missionAgain.json()).earned, 0);

  const finish = await app.request('/me/episodes/ceo-contract-1/reward', json({}, token));
  const finishBody = await finish.json();
  assert.equal(finish.status, 200);
  assert.equal(finishBody.earned, 8);
  assert.equal(finishBody.points, 33);
  const finishAgain = await app.request('/me/episodes/ceo-contract-1/reward', json({}, token));
  assert.equal((await finishAgain.json()).earned, 0);

  const missing = await app.request('/me/episodes/not-a-real-episode/reward', json({}, token));
  assert.equal(missing.status, 404);

  const poor = await app.request('/me/skins/hair-violet/buy', json({}, token));
  assert.equal(poor.status, 402);
  const unknown = await app.request('/me/skins/not-a-skin/buy', json({}, token));
  assert.equal(unknown.status, 404);

  const buy = await app.request('/me/skins/skin-sand/buy', json({}, token));
  const buyBody = await buy.json();
  assert.equal(buy.status, 200);
  assert.equal(buyBody.charged, 10);
  assert.equal(buyBody.points, 23);
  assert.equal(buyBody.owned.some((row: { id: string }) => row.id === 'skin-sand'), true);

  const buyAgain = await app.request('/me/skins/skin-sand/buy', json({}, token));
  const buyAgainBody = await buyAgain.json();
  assert.equal(buyAgain.status, 200);
  assert.equal(buyAgainBody.charged, 0);
  assert.equal(buyAgainBody.points, 23);

  const equip = await app.request('/me/skins/skin-sand/equip', json({}, token));
  const equipBody = await equip.json();
  assert.equal(equip.status, 200);
  assert.equal(equipBody.owned.find((row: { id: string; equipped: boolean }) => row.id === 'skin-sand').equipped, true);

  const wallet = await app.request('/me/wallet', { headers: { authorization: `Bearer ${token}` } });
  const walletBody = await wallet.json();
  assert.equal(walletBody.points, 23);
  assert.equal(walletBody.coins, 0);
  assert.equal(walletBody.streak, 1);
  assert.equal(walletBody.lastCheckIn, checkinBody.date);
  assert.equal(
    walletBody.transactions.some((item: { title: string; amount: number }) => item.title === 'Sand' && item.amount === -10),
    true,
  );

  const claimed = await app.request(`/me/wallet?localDate=${checkinBody.date}`, {
    headers: { authorization: `Bearer ${token}` },
  });
  const claimedBody = await claimed.json();
  assert.equal(claimedBody.claimedMissions.includes('checkin'), true);
  assert.equal(claimedBody.points, 23);
});

const companionPayload = {
  memory: {
    companionName: 'Lama',
    viewerName: 'Dana',
    lookSummary: 'woman, long hair, black outfit',
    equippedSkins: ['Sand'],
  },
  messages: [
    { role: 'companion', text: 'Hey Dana. Talk to me.' },
    { role: 'viewer', text: 'What should I watch tonight?' },
  ],
};

test('companion messages require a session', async () => {
  const response = await app.request('/companion/messages', json(companionPayload));
  assert.equal(response.status, 401);
  const duplicate = await app.request('/api/companion/messages', json(companionPayload));
  assert.equal(duplicate.status, 401);
});

test('companion does not call out when the model key is missing', async () => {
  const calls: string[] = [];
  const original = globalThis.fetch;
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    calls.push(url);
    return original(input, init);
  }) as typeof fetch;
  process.env.COMPANION_LLM_BASE_URL = 'https://llm.example/v1';
  process.env.COMPANION_LLM_MODEL = 'should-not-run';
  delete process.env.COMPANION_LLM_API_KEY;
  try {
    const guestResponse = await app.request('/auth/guest', json({ deviceId: 'device-companion-key', platform: 'ios' }));
    const guest = await guestResponse.json();
    assert.equal(guestResponse.status, 200);
    const token = guest.token as string;
    const response = await app.request('/companion/messages', json(companionPayload, token));
    const body = await response.json();
    assert.equal(response.status, 503);
    assert.equal(body.error, 'companion_unavailable');
    assert.equal(
      calls.some((url) => url.includes('llm.example') || url.includes('/chat/completions')),
      false,
    );

    process.env.COMPANION_LLM_API_KEY = 'test-key';
    delete process.env.COMPANION_LLM_MODEL;
    const noModel = await app.request('/companion/messages', json(companionPayload, token));
    assert.equal(noModel.status, 503);
    assert.equal(
      calls.some((url) => url.includes('llm.example') || url.includes('/chat/completions')),
      false,
    );
  } finally {
    globalThis.fetch = original;
    delete process.env.COMPANION_LLM_API_KEY;
    delete process.env.COMPANION_LLM_BASE_URL;
    delete process.env.COMPANION_LLM_MODEL;
    setCompanionCompletionForTests(undefined);
  }
});

test('companion returns catalog ids from a mocked provider', async () => {
  let calls = 0;
  let seen: Array<{ role: string; content: string }> = [];
  setCompanionCompletionForTests({
    async complete(messages) {
      calls += 1;
      seen = messages;
      return JSON.stringify({
        text: 'Start with these, then tell me if they hit.',
        seriesIds: ['ceo-contract', 'The Twin Who Came Back', 'not-a-show', 'secret-wife'],
      });
    },
  });
  process.env.COMPANION_LLM_API_KEY = 'test-key';
  process.env.COMPANION_LLM_BASE_URL = 'https://llm.example/v1';
  process.env.COMPANION_LLM_MODEL = 'test-model';
  try {
    const guestResponse = await app.request('/auth/guest', json({ deviceId: 'device-companion-mock', platform: 'ios' }));
    const guest = await guestResponse.json();
    const token = guest.token as string;
    const response = await app.request('/companion/messages', json(companionPayload, token));
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(calls, 1);
    assert.match(seen[0].content, /You are Lama/);
    assert.match(seen[0].content, /Her name is Dana/);
    assert.match(seen[0].content, /long hair/);
    assert.match(seen[0].content, /No account facts were sent/);
    assert.match(seen[0].content, /ceo-contract — The CEO's Contract Bride/);
    assert.equal(seen[1].content, 'Hey Dana. Talk to me.');
    assert.equal(seen[2].content, 'What should I watch tonight?');
    assert.deepEqual(body, {
      text: 'Start with these, then tell me if they hit.',
      seriesIds: ['ceo-contract', 'twin-return', 'secret-wife'],
    });
    const duplicate = await app.request('/api/companion/messages', json(companionPayload, token));
    assert.equal(duplicate.status, 200);
    assert.deepEqual(await duplicate.json(), body);

    setCompanionCompletionForTests({
      async complete() {
        return 'not json';
      },
    });
    const broken = await app.request('/companion/messages', json(companionPayload, token));
    assert.equal(broken.status, 502);
  } finally {
    setCompanionCompletionForTests(undefined);
    delete process.env.COMPANION_LLM_API_KEY;
    delete process.env.COMPANION_LLM_BASE_URL;
    delete process.env.COMPANION_LLM_MODEL;
  }
});

test('welcome gift, 10-coin episodes, comment coins, and a single-episode ad', async () => {
  const guestResponse = await app.request(
    '/auth/guest',
    json({ deviceId: 'device-economy-001', platform: 'ios' }),
  );
  const guest = await guestResponse.json();
  assert.equal(guestResponse.status, 200);
  const token = guest.token as string;

  const wallet = await app.request('/me/wallet', { headers: { authorization: `Bearer ${token}` } });
  const walletBody = await wallet.json();
  assert.equal(walletBody.coins, 50);
  assert.equal(walletBody.welcomePopupPending, true);

  const again = await app.request('/auth/guest', json({ deviceId: 'device-economy-001', platform: 'ios' }));
  const same = await again.json();
  assert.equal(same.user.id, guest.user.id);
  const walletAgain = await app.request('/me/wallet', { headers: { authorization: `Bearer ${same.token}` } });
  const walletAgainBody = await walletAgain.json();
  assert.equal(walletAgainBody.coins, 50);
  assert.equal(walletAgainBody.welcomePopupPending, true);

  const dismiss = await app.request('/me/welcome/dismiss', json({}, token));
  assert.equal(dismiss.status, 200);
  const afterDismiss = await app.request('/me/wallet', { headers: { authorization: `Bearer ${token}` } });
  const afterDismissBody = await afterDismiss.json();
  assert.equal(afterDismissBody.welcomePopupPending, false);
  assert.equal(afterDismissBody.coins, 50);

  const locked = await app.request('/episodes/ten-thousand-dollar-bet-2/playback', {
    headers: { authorization: `Bearer ${token}` },
  });
  const lockedBody = await locked.json();
  assert.equal(locked.status, 200);
  assert.equal(lockedBody.status, 'locked');
  assert.equal(lockedBody.coinPrice, 10);

  const unlock = await app.request(
    '/episodes/ten-thousand-dollar-bet-2/unlock',
    json({ method: 'coins', idempotencyKey: 'economy-unlock-1' }, token),
  );
  const unlockBody = await unlock.json();
  assert.equal(unlock.status, 200);
  assert.equal(unlockBody.charged, 10);
  assert.equal(unlockBody.coins, 40);

  const comment = await app.request(
    '/me/series/stolen-by-the-outlaw-elf/comment-reward',
    json({}, token),
  );
  const commentBody = await comment.json();
  assert.equal(comment.status, 200);
  assert.equal(commentBody.earned, 5);
  assert.equal(commentBody.coins, 45);
  const repeat = await app.request(
    '/me/series/stolen-by-the-outlaw-elf/comment-reward',
    json({}, token),
  );
  assert.equal((await repeat.json()).earned, 0);
  const other = await app.request('/me/series/better-than-him/comment-reward', json({}, token));
  const otherBody = await other.json();
  assert.equal(otherBody.earned, 5);
  assert.equal(otherBody.commentSeriesRewarded, 2);

  const beforeAd = await app.request('/me/wallet', { headers: { authorization: `Bearer ${token}` } });
  const coinsBeforeAd = (await beforeAd.json()).coins as number;
  const ad = await app.request('/ads/reward-ticket', json({ episodeId: 'ten-thousand-dollar-bet-3' }, token));
  const adBody = await ad.json();
  assert.equal(ad.status, 200);
  assert.equal(adBody.unlocked, true);
  assert.equal(adBody.episodeId, 'ten-thousand-dollar-bet-3');
  const playAd = await app.request('/episodes/ten-thousand-dollar-bet-3/playback', {
    headers: { authorization: `Bearer ${token}` },
  });
  assert.notEqual((await playAd.json()).status, 'locked');
  const playNext = await app.request('/episodes/ten-thousand-dollar-bet-4/playback', {
    headers: { authorization: `Bearer ${token}` },
  });
  assert.equal((await playNext.json()).status, 'locked');
  const afterAd = await app.request('/me/wallet', { headers: { authorization: `Bearer ${token}` } });
  const afterAdBody = await afterAd.json();
  assert.equal(afterAdBody.coins, coinsBeforeAd);
  assert.equal(afterAdBody.unlocked.includes('ten-thousand-dollar-bet-3'), true);
  assert.equal(afterAdBody.unlocked.includes('ten-thousand-dollar-bet-4'), false);
});
