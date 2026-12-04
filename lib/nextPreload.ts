export function nextPlayableEpisode<T>(episodes: T[], index: number, playable: (episode: T) => boolean) {
  const next = episodes[index + 1];
  if (!next || !playable(next)) return null;
  return next;
}
