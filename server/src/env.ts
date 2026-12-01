export type ServerEnv = {
  databaseUrl: string;
  forcePglite: boolean;
  pgliteMemory: boolean;
  betterAuthSecret: string;
  betterAuthUrl: string;
  appleClientId: string;
  appleClientSecret: string;
  appleBundleId: string;
  googleClientId: string;
  googleClientSecret: string;
  muxSigningKeyId: string;
  muxSigningPrivateKey: string;
  muxTokenId: string;
  muxTokenSecret: string;
  revenueCatWebhookAuthorization: string;
  revenueCatSecretApiKey: string;
  companionLlmApiKey: string;
  companionLlmBaseUrl: string;
  companionLlmModel: string;
  port: number;
};

export function readEnv(): ServerEnv {
  return {
    databaseUrl: process.env.DATABASE_URL?.trim() ?? '',
    forcePglite: process.env.DRAMALAMA_DB === 'pglite',
    pgliteMemory: process.env.PGLITE_MEMORY === '1',
    betterAuthSecret: process.env.BETTER_AUTH_SECRET?.trim() ?? '',
    betterAuthUrl: process.env.BETTER_AUTH_URL?.trim() || 'http://localhost:8787',
    appleClientId: process.env.APPLE_CLIENT_ID?.trim() ?? '',
    appleClientSecret: process.env.APPLE_CLIENT_SECRET?.trim() ?? '',
    appleBundleId: process.env.APPLE_APP_BUNDLE_ID?.trim() ?? '',
    googleClientId: process.env.GOOGLE_CLIENT_ID?.trim() ?? '',
    googleClientSecret: process.env.GOOGLE_CLIENT_SECRET?.trim() ?? '',
    muxSigningKeyId: process.env.MUX_SIGNING_KEY_ID?.trim() ?? '',
    muxSigningPrivateKey: process.env.MUX_SIGNING_PRIVATE_KEY?.trim() ?? '',
    muxTokenId: process.env.MUX_TOKEN_ID?.trim() ?? '',
    muxTokenSecret: process.env.MUX_TOKEN_SECRET?.trim() ?? '',
    revenueCatWebhookAuthorization: process.env.REVENUECAT_WEBHOOK_AUTHORIZATION?.trim() ?? '',
    revenueCatSecretApiKey: process.env.REVENUECAT_SECRET_API_KEY?.trim() ?? '',
    companionLlmApiKey: process.env.COMPANION_LLM_API_KEY?.trim() ?? '',
    companionLlmBaseUrl: process.env.COMPANION_LLM_BASE_URL?.trim() ?? '',
    companionLlmModel: process.env.COMPANION_LLM_MODEL?.trim() ?? '',
    port: Number(process.env.PORT ?? 8787),
  };
}

export function usingNeon(env: ServerEnv) {
  return Boolean(env.databaseUrl) && !env.forcePglite;
}

export function appleReady(env: ServerEnv) {
  return Boolean(env.appleClientId && env.appleClientSecret && env.appleBundleId);
}

export function googleReady(env: ServerEnv) {
  return Boolean(env.googleClientId && env.googleClientSecret);
}

export function muxPlaybackReady(env: ServerEnv) {
  return Boolean(env.muxSigningKeyId && env.muxSigningPrivateKey);
}
