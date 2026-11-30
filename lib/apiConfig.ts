import { Platform } from 'react-native';

export const apiBase = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/$/, '');
export const apiEnabled = apiBase.length > 0;

export function devicePlatform() {
  if (Platform.OS === 'ios' || Platform.OS === 'android' || Platform.OS === 'web') return Platform.OS;
  return 'web' as const;
}
