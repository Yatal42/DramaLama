import type { ImageSourcePropType } from 'react-native';

const localPosters: Record<string, ImageSourcePropType> = {
  'ten-thousand-dollar-bet': require('@/assets/posters/ten-thousand-dollar-bet.jpeg'),
  'stolen-by-the-outlaw-elf': require('@/assets/posters/stolen-by-the-outlaw-elf.jpg'),
  'better-than-him': require('@/assets/posters/better-than-him.jpeg'),
};

export function posterSource(show: { id: string; poster: string }): ImageSourcePropType {
  return localPosters[show.id] ?? { uri: show.poster };
}

export function posterUri(show: { id: string; poster: string }) {
  const local = localPosters[show.id];
  if (typeof local === 'string') return local;
  if (local && typeof local === 'object' && 'uri' in local && typeof local.uri === 'string') return local.uri;
  return show.poster;
}
