function clean(value: string | null | undefined) {
  const trimmed = value?.trim() ?? '';
  return trimmed.length > 0 ? trimmed : null;
}

function isPlayableMedia(url: string) {
  const lower = url.toLowerCase();
  return (
    lower.includes('.m3u8') ||
    lower.includes('stream.mux.com') ||
    lower.includes('.mp4') ||
    lower.includes('.m4s') ||
    /\.ts(\?|$)/.test(lower)
  );
}

export function openingStill(input: {
  episodePoster?: string | null;
  seriesPoster?: string | null;
  playbackPoster?: string | null;
}) {
  const episodePoster = clean(input.episodePoster);
  if (episodePoster && !isPlayableMedia(episodePoster)) return episodePoster;
  const playbackPoster = clean(input.playbackPoster);
  if (playbackPoster && !isPlayableMedia(playbackPoster)) return playbackPoster;
  const seriesPoster = clean(input.seriesPoster);
  if (seriesPoster && !isPlayableMedia(seriesPoster)) return seriesPoster;
  return null;
}
