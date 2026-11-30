import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { apiBase, apiEnabled, devicePlatform } from '@/lib/apiConfig';

const tokenKey = 'dramalama.session';
const deviceKey = 'dramalama.deviceId';

let token: string | null = null;
let pending: Promise<string | null> | null = null;
const listeners = new Set<(value: string | null) => void>();

export function getToken() {
  return token;
}

export function subscribeSession(listener: (value: string | null) => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

async function readSecret(key: string) {
  if (Platform.OS === 'web') return AsyncStorage.getItem(key);
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    return AsyncStorage.getItem(key);
  }
}

async function writeSecret(key: string, value: string) {
  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(key, value);
    return;
  }
  try {
    await SecureStore.setItemAsync(key, value);
  } catch {
    await AsyncStorage.setItem(key, value);
  }
}

async function clearSecret(key: string) {
  if (Platform.OS === 'web') {
    await AsyncStorage.removeItem(key);
    return;
  }
  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    await AsyncStorage.removeItem(key);
  }
}

async function deviceId() {
  const existing = await AsyncStorage.getItem(deviceKey);
  if (existing) return existing;
  const created = `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  await AsyncStorage.setItem(deviceKey, created);
  return created;
}

function remember(next: string | null) {
  token = next;
  listeners.forEach((listener) => listener(next));
}

export async function ensureGuest(forceNew = false) {
  if (!apiEnabled) return null;
  if (!forceNew && token) return token;
  if (pending && !forceNew) return pending;
  const run = (async () => {
    if (!forceNew) {
      const stored = await readSecret(tokenKey);
      if (stored) {
        remember(stored);
        return stored;
      }
    }
    const response = await fetch(`${apiBase}/auth/guest`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        deviceId: await deviceId(),
        platform: devicePlatform(),
        appVersion: '1.0.0',
        forceNew,
      }),
    });
    if (!response.ok) return null;
    const body = (await response.json()) as { token?: string };
    if (!body.token) return null;
    await writeSecret(tokenKey, body.token);
    remember(body.token);
    return body.token;
  })();
  pending = run;
  try {
    return await run;
  } finally {
    if (pending === run) pending = null;
  }
}

export async function replaceToken(next: string | null) {
  if (next) await writeSecret(tokenKey, next);
  else await clearSecret(tokenKey);
  remember(next);
}
