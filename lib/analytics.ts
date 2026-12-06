export type AnalyticsEventName =
  | 'app_open'
  | 'feed_view'
  | 'series_view'
  | 'episode_start'
  | 'episode_complete'
  | 'episode_drop'
  | 'paywall_view'
  | 'unlock_coins'
  | 'ad_reward'
  | 'purchase_start'
  | 'purchase_success'
  | 'subscription_start'
  | 'search'
  | 'save'
  | 'like'
  | 'share'
  | 'store_view';

export type AnalyticsProperties = Record<string, string | number | boolean | null>;

export type AnalyticsRecord = {
  event: AnalyticsEventName;
  properties: AnalyticsProperties;
  distinctId: string;
};

const cap = 50;
const records: AnalyticsRecord[] = [];
let anonymousId = '';
let knownCustomerId = '';

function customerFrom(properties: AnalyticsProperties) {
  const value = properties.customerId;
  return typeof value === 'string' && value ? value : '';
}

function distinctId(properties: AnalyticsProperties) {
  const customerId = customerFrom(properties);
  if (customerId) {
    knownCustomerId = customerId;
    return customerId;
  }
  if (knownCustomerId) return knownCustomerId;
  if (!anonymousId) {
    anonymousId = `anon-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }
  return anonymousId;
}

export function track(event: AnalyticsEventName, properties: AnalyticsProperties = {}) {
  const distinct_id = distinctId(properties);
  const stored = { ...properties };
  records.push({ event, properties: stored, distinctId: distinct_id });
  if (records.length > cap) records.splice(0, records.length - cap);
  const apiKey = (process.env.EXPO_PUBLIC_POSTHOG_KEY ?? '').trim();
  if (!apiKey) return;
  const host = (process.env.EXPO_PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com').replace(/\/$/, '');
  try {
    void fetch(`${host}/capture/`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        api_key: apiKey,
        event,
        properties: stored,
        distinct_id,
      }),
    }).catch(() => {});
  } catch {
    return;
  }
}

export function recordedEvents() {
  return records.slice();
}

export function resetAnalytics() {
  records.length = 0;
  anonymousId = '';
  knownCustomerId = '';
}
