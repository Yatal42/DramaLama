import { Image, type ImageSourcePropType } from 'react-native';

const localPosters: Record<string, ImageSourcePropType> = {
  'ten-thousand-dollar-bet': require('@/assets/posters/ten-thousand-dollar-bet.jpg'),
  'stolen-by-the-outlaw-elf': require('@/assets/posters/stolen-by-the-outlaw-elf.jpg'),
  'better-than-him': require('@/assets/posters/better-than-him.jpg'),
};

export function posterSource(show: { id: string; poster: string }): ImageSourcePropType {
  return localPosters[show.id] ?? { uri: show.poster };
}

export function posterUri(show: { id: string; poster: string }) {
  const local = localPosters[show.id];
  if (!local) return show.poster;
  return Image.resolveAssetSource(local).uri;
}
