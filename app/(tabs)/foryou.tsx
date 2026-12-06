import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EpisodeSheet } from '@/components/EpisodeSheet';
import { Icon } from '@/components/Icon';
import { ShortPage } from '@/components/ShortPlayer';
import { colors } from '@/constants/theme';
import { useCatalog } from '@/context/Catalog';
import { usePlayback } from '@/context/Playback';
import { useWallet } from '@/context/Wallet';
import { type Series } from '@/data/catalog';
import { track } from '@/lib/analytics';
import { openEpisode } from '@/lib/nav';
import { nextPlayableEpisode } from '@/lib/nextPreload';
import { preloadUnlockedEpisode } from '@/lib/preloadPlayback';

const forYouLead = ['ten-thousand-dollar-bet', 'stolen-by-the-outlaw-elf'];

function orderForYou(list: Series[]) {
  const rank = (id: string) => {
    const place = forYouLead.indexOf(id);
    return place === -1 ? forYouLead.length : place;
  };
  return [...list].sort((a, b) => rank(a.id) - rank(b.id));
}

export default function ForYouScreen() {
  const insets = useSafeAreaInsets();
  const wallet = useWallet();
  const { markProgress } = usePlayback();
  const playhead = useRef({ seriesId: '', episodeId: '', positionSec: 0 });
  const customerIdRef = useRef(wallet.customerId);
  const { hideMature, trending } = useCatalog();
  const feed = useMemo(
    () => orderForYou(hideMature(trending, wallet.matureFilter)),
    [hideMature, trending, wallet.matureFilter],
  );
  const [height, setHeight] = useState(0);
  const [index, setIndex] = useState(0);
  const [focused, setFocused] = useState(true);
  const [muted, setMuted] = useState(false);
  const [chromeOn, setChromeOn] = useState(true);
  const [sheetShow, setSheetShow] = useState<Series | null>(null);
  const safeIndex = Math.min(index, Math.max(feed.length - 1, 0));
  const [chromeIndex, setChromeIndex] = useState(safeIndex);
  if (chromeIndex !== safeIndex) {
    setChromeIndex(safeIndex);
    setChromeOn(true);
  }
  const upcoming = nextPlayableEpisode(feed, safeIndex, (show) => {
    const episode = show.episodes[0];
    return Boolean(episode && wallet.canWatch(show, episode));
  });

  useEffect(() => {
    customerIdRef.current = wallet.customerId;
  }, [wallet.customerId]);

  useEffect(() => {
    const episode = upcoming?.episodes[0];
    if (!focused || !episode) return;
    preloadUnlockedEpisode(episode.id, episode.videoUrl, true);
  }, [focused, upcoming]);

  function watchSeries(show: Series) {
    const episode = show.episodes[0];
    if (!episode) return;
    const head = playhead.current;
    if (head.seriesId === show.id && head.episodeId === episode.id && head.positionSec > 1) {
      markProgress(show.id, episode.id, head.positionSec);
    }
    openEpisode(show.id, episode.id);
  }

  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      const handle = setTimeout(() => {
        track('feed_view', { customerId: customerIdRef.current });
      }, 0);
      return () => {
        clearTimeout(handle);
        setFocused(false);
      };
    }, [setFocused]),
  );

  return (
    <View style={styles.screen} onLayout={(event) => setHeight(event.nativeEvent.layout.height)}>
      {height > 0 ? (
        <FlatList
          data={feed}
          extraData={`${safeIndex}-${focused}-${sheetShow?.id}-${muted}-${wallet.captions}`}
          keyExtractor={(item) => item.id}
          pagingEnabled
          showsVerticalScrollIndicator={false}
          decelerationRate="fast"
          windowSize={3}
          initialNumToRender={2}
          maxToRenderPerBatch={2}
          getItemLayout={(_, itemIndex) => ({ length: height, offset: height * itemIndex, index: itemIndex })}
          onMomentumScrollEnd={(event) =>
            setIndex(Math.min(feed.length - 1, Math.max(0, Math.round(event.nativeEvent.contentOffset.y / height))))
          }
          renderItem={({ item, index: itemIndex }) => (
            <ShortPage
              show={item}
              episode={item.episodes[0]}
              customerId={wallet.customerId}
              height={height}
              near={Math.abs(itemIndex - safeIndex) <= 1}
              active={focused && !sheetShow && itemIndex === safeIndex}
              muted={muted}
              captions={wallet.captions}
              loop
              onProgress={
                itemIndex === safeIndex
                  ? (positionSec) => {
                      const episode = item.episodes[0];
                      if (!episode) return;
                      playhead.current = { seriesId: item.id, episodeId: episode.id, positionSec };
                    }
                  : undefined
              }
              onChromeVisible={itemIndex === safeIndex ? setChromeOn : undefined}
              onEpisodes={() => setSheetShow(item)}
              info={<FeedInfo show={item} onWatch={() => watchSeries(item)} />}
            />
          )}
        />
      ) : null}

      <View
        pointerEvents={chromeOn ? 'auto' : 'none'}
        style={[styles.top, { paddingTop: insets.top + 8, opacity: chromeOn ? 1 : 0 }]}>
        <Pressable onPress={() => setMuted((value) => !value)} style={styles.topButton}>
          <Icon name={muted ? 'mute' : 'volume'} size={18} color={colors.text} />
        </Pressable>
        <Text style={styles.topTitle}>For You</Text>
        <Pressable onPress={() => wallet.setPref({ captions: !wallet.captions })} style={styles.topButton}>
          <Icon name="captions" size={18} color={wallet.captions ? colors.accent : colors.text} />
        </Pressable>
      </View>

      {sheetShow ? (
        <EpisodeSheet
          show={sheetShow}
          visible
          currentNumber={1}
          onClose={() => setSheetShow(null)}
          onSelect={(episode) => openEpisode(sheetShow.id, episode.id)}
        />
      ) : null}
    </View>
  );
}

function FeedInfo({ show, onWatch }: { show: Series; onWatch: () => void }) {
  return (
    <View>
      <View style={styles.tags}>
        <Text style={styles.genre}>{show.genre}</Text>
        {show.tags.slice(0, 2).map((tag) => (
          <Text key={tag} style={styles.tag}>
            #{tag}
          </Text>
        ))}
      </View>
      <Text style={styles.title}>{show.title}</Text>
      <Text style={styles.synopsis} numberOfLines={2}>
        {show.synopsis}
      </Text>
      <Pressable
        onPress={onWatch}
        style={({ pressed }) => [styles.cta, pressed && styles.pressed]}>
        <Icon name="episodes" size={16} color={colors.text} />
        <Text style={styles.ctaText}>Watch full series · {show.episodes.length} episodes</Text>
        <Icon name="forward" size={14} color={colors.text} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#000',
  },
  top: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  topButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(14,7,10,0.42)',
    borderWidth: 1,
    borderColor: 'rgba(255,244,240,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.8,
    textShadowColor: 'rgba(14,7,10,0.8)',
    textShadowRadius: 8,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 6,
  },
  genre: {
    color: colors.onAccent,
    backgroundColor: colors.accent,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.4,
    borderRadius: 999,
    overflow: 'hidden',
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  tag: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 12,
    fontWeight: '600',
  },
  title: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.4,
    textShadowColor: 'rgba(14,7,10,0.85)',
    textShadowRadius: 10,
  },
  synopsis: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
  },
  cta: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(14,7,10,0.4)',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,244,240,0.22)',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  ctaText: {
    flex: 1,
    color: colors.text,
    fontSize: 13,
    fontWeight: '800',
  },
  pressed: {
    transform: [{ scale: 0.98 }],
    opacity: 0.9,
  },
});
