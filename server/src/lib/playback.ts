import { createSign } from 'node:crypto';

import { muxPlaybackReady, readEnv } from '../env';
import { accessToEpisode, walletView } from './money';

function base64url(value: string) {
  return Buffer.from(value).toString('base64url');
}

function signingKey(raw: string) {
  if (raw.includes('BEGIN')) return raw.replace(/\\n/g, '\n');
  return Buffer.from(raw, 'base64').toString('utf8');
}

export function signMuxPlayback(playbackId: string, keyId: string, privateKey: string, ttlSec = 2 * 60 * 60) {
  const exp = Math.floor(Date.now() / 1000) + ttlSec;
  const header = base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT', kid: keyId }));
  const payload = base64url(JSON.stringify({ sub: playbackId, aud: 'v', exp, kid: keyId }));
  const data = `${header}.${payload}`;
  const signer = createSign('RSA-SHA256');
  signer.update(data);
  signer.end();
  const signature = signer.sign(signingKey(privateKey)).toString('base64url');
  return {
    url: `https://stream.mux.com/${playbackId}.m3u8?token=${data}.${signature}`,
    expiresAt: new Date(exp * 1000).toISOString(),
  };
}

export async function playbackFor(userId: string, episodeId: string) {
  const access = await accessToEpisode(userId, episodeId);
  const wallet = await walletView(userId);
  if (!access.allowed) {
    return {
      status: 'locked' as const,
      episodeId,
      seriesId: access.show.id,
      coinPrice: access.price,
      free: false,
      vip: wallet.vipActive,
      balance: { paidCoins: wallet.paidCoins, bonusCoins: wallet.bonusCoins, coins: wallet.coins },
      methods: ['coins', 'vip', 'ad'] as const,
    };
  }
  const env = readEnv();
  if (muxPlaybackReady(env) && access.episode.muxPlaybackId) {
    const signed = signMuxPlayback(access.episode.muxPlaybackId, env.muxSigningKeyId, env.muxSigningPrivateKey);
    return {
      status: 'ready' as const,
      mode: 'mux' as const,
      production: true,
      episodeId,
      seriesId: access.show.id,
      url: signed.url,
      expiresAt: signed.expiresAt,
    };
  }
  if (access.episode.devPlaybackUrl) {
    return {
      status: 'ready' as const,
      mode: 'dev-fallback' as const,
      production: false,
      episodeId,
      seriesId: access.show.id,
      url: access.episode.devPlaybackUrl,
      expiresAt: null,
    };
  }
  return {
    status: 'unavailable' as const,
    mode: 'none' as const,
    production: false,
    episodeId,
    seriesId: access.show.id,
    url: null,
    expiresAt: null,
  };
}
