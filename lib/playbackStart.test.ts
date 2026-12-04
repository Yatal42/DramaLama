import assert from 'node:assert/strict';
import { test } from 'node:test';

import { lowestVariantUrl } from './manifestWarm';
import { nextPlayableEpisode } from './nextPreload';
import { openingStill } from './openingStill';

test('opening image prefers a still and rejects a playable video url', () => {
  assert.equal(
    openingStill({
      episodePoster: 'https://images.example/ep.jpg',
      seriesPoster: 'https://images.example/series.jpg',
      playbackPoster: 'https://stream.mux.com/abc.m3u8?token=secret',
    }),
    'https://images.example/ep.jpg',
  );
  assert.equal(
    openingStill({
      seriesPoster: 'https://images.example/series.jpg',
      playbackPoster: 'https://stream.mux.com/abc.m3u8?token=secret',
    }),
    'https://images.example/series.jpg',
  );
  assert.equal(
    openingStill({
      playbackPoster: 'https://image.mux.com/abc/thumbnail.jpg?token=still',
      seriesPoster: 'https://images.example/series.jpg',
    }),
    'https://image.mux.com/abc/thumbnail.jpg?token=still',
  );
});

test('next episode is prefetched only when it is playable', () => {
  const episodes = [{ id: 'ep-1' }, { id: 'ep-2' }, { id: 'ep-3' }];
  assert.equal(
    nextPlayableEpisode(episodes, 0, (episode) => episode.id === 'ep-1'),
    null,
  );
  assert.equal(nextPlayableEpisode(episodes, 0, (episode) => episode.id !== 'ep-3')?.id, 'ep-2');
  assert.equal(nextPlayableEpisode(episodes, 2, () => true), null);
});

test('manifest warm targets the lowest bandwidth variant', () => {
  const master = [
    '#EXTM3U',
    '#EXT-X-STREAM-INF:BANDWIDTH=2500000,RESOLUTION=720x1280',
    'high.m3u8?token=keep',
    '#EXT-X-STREAM-INF:BANDWIDTH=400000,RESOLUTION=270x480',
    'low.m3u8?token=keep',
  ].join('\n');
  const picked = lowestVariantUrl(master, 'https://stream.example/master.m3u8?token=keep');
  assert.equal(picked, 'https://stream.example/low.m3u8?token=keep');
  assert.equal(lowestVariantUrl('#EXTM3U\n#EXTINF:5,\nseg.ts', 'https://stream.example/low.m3u8'), null);
});
