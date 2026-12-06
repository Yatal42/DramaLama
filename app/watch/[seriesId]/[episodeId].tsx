import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EpisodeSheet } from '@/components/EpisodeSheet';
import { Icon } from '@/components/Icon';
import { PaywallSheet } from '@/components/PaywallSheet';
import { Poster } from '@/components/Poster';
import { QuizPrompt } from '@/components/QuizPrompt';
import { ShortPage } from '@/components/ShortPlayer';
import { colors } from '@/constants/theme';
import { usePlayback } from '@/context/Playback';
import { useWallet } from '@/context/Wallet';
import { useCatalog } from '@/context/Catalog';
import type { Episode, Series } from '@/data/catalog';
import { goBack } from '@/lib/nav';
import { episodeCoinPrice } from '@/lib/rewards';
import { nextPlayableEpisode } from '@/lib/nextPreload';
import { preloadUnlockedEpisode } from '@/lib/preloadPlayback';
import { dismissQuizPrompt, quizPromptDismissed } from '@/lib/quizSession';

const speeds = [1, 1.25, 1.5, 2];

export default function WatchScreen() {
  const params = useLocalSearchParams<{ seriesId: string; episodeId: string }>();
  const { getSeries } = useCatalog();
  const show = getSeries(params.seriesId ?? '');

  if (!show) {
    return (
      <View style={styles.missing}>
        <Text style={styles.missingText}>Episode not found</Text>
        <Pressable onPress={goBack}>
          <Text style={styles.accentText}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  return <SeriesPlayer show={show} episodeId={params.episodeId ?? ''} />;
}

function SeriesPlayer({ show, episodeId }: { show: Series; episodeId: string }) {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const { getProgress } = usePlayback();
  const wallet = useWallet();
  const listRef = useRef<FlatList<Episode>>(null);
  const autoTried = useRef('');
  const booted = useRef(false);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const initialIndex = Math.max(
    0,
    show.episodes.findIndex((item) => item.id === episodeId),
  );
  const pageRef = useRef(initialIndex);
  const heightRef = useRef(0);
  const acceptScroll = useRef(initialIndex === 0);
  const [initialStart] = useState(() => {
    const saved = getProgress(show.id);
    return saved && saved.episodeId === show.episodes[initialIndex].id ? saved.positionSec : 0;
  });
  const [height, setHeight] = useState(0);
  const [index, setIndex] = useState(initialIndex);
  const [sheet, setSheet] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [muted, setMuted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [paywallFor, setPaywallFor] = useState<string | null>(null);
  const [quizOpen, setQuizOpen] = useState(false);
  const [justUnlocked, setJustUnlocked] = useState(false);
  const [adRunning, setAdRunning] = useState(false);
  const [chromeOn, setChromeOn] = useState(true);
  const [chromeIndex, setChromeIndex] = useState(index);
  if (chromeIndex !== index) {
    setChromeIndex(index);
    setChromeOn(true);
  }
  const current = show.episodes[index];
  const locked = !wallet.canWatch(show, current);
  const paywallVisible = locked && paywallFor === current.id;
  const nextEpisode = nextPlayableEpisode(show.episodes, index, (episode) => wallet.canWatch(show, episode));

  useEffect(() => {
    if (!focused || !nextEpisode) return;
    preloadUnlockedEpisode(nextEpisode.id, nextEpisode.videoUrl, true);
  }, [focused, nextEpisode]);

  function maybeAutoUnlock(episode: Episode) {
    if (wallet.canWatch(show, episode)) return;
    if (!wallet.autoUnlock || wallet.coins < episodeCoinPrice) return;
    if (autoTried.current === episode.id) return;
    autoTried.current = episode.id;
    void wallet.unlockWithCoins(episode.id, episodeCoinPrice, `${show.title} · Ep. ${episode.number}`).then((result) => {
      if (result.ok) setJustUnlocked(true);
    });
  }

  function rememberPage(next: number) {
    if (adRunning) return;
    if (next === pageRef.current) return;
    pageRef.current = next;
    setFinished(false);
    setPaywallFor(null);
    setIndex(next);
    const episode = show.episodes[next];
    if (episode) maybeAutoUnlock(episode);
  }

  function applyOffset(offsetY: number) {
    const pageHeight = heightRef.current;
    if (pageHeight <= 0) return;
    const next = Math.min(show.episodes.length - 1, Math.max(0, Math.round(offsetY / pageHeight)));
    if (Math.abs(offsetY - next * pageHeight) > 48) return;
    if (!acceptScroll.current) {
      if (next === pageRef.current) acceptScroll.current = true;
      return;
    }
    rememberPage(next);
  }

  function noteOffset(offsetY: number) {
    if (settleTimer.current) clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(() => applyOffset(offsetY), 140);
  }

  function jumpTo(target: number, animated: boolean) {
    if (adRunning) return;
    if (settleTimer.current) clearTimeout(settleTimer.current);
    acceptScroll.current = true;
    setFinished(false);
    pageRef.current = target;
    setIndex(target);
    const episode = show.episodes[target];
    if (episode) maybeAutoUnlock(episode);
    listRef.current?.scrollToIndex({ index: target, animated });
  }

  function goNext(from: number) {
    if (from + 1 < show.episodes.length) jumpTo(from + 1, true);
    else setFinished(true);
  }

  useEffect(() => {
    if (!justUnlocked) return;
    const handle = setTimeout(() => setJustUnlocked(false), 1400);
    return () => clearTimeout(handle);
  }, [justUnlocked]);

  useEffect(() => {
    const handle = setTimeout(() => {
      acceptScroll.current = true;
    }, 600);
    return () => {
      clearTimeout(handle);
      if (settleTimer.current) clearTimeout(settleTimer.current);
    };
  }, []);

  return (
    <View
      style={styles.screen}
      onLayout={(event) => {
        const nextHeight = event.nativeEvent.layout.height;
        heightRef.current = nextHeight;
        setHeight(nextHeight);
        if (!booted.current) {
          booted.current = true;
          maybeAutoUnlock(show.episodes[index]);
        }
      }}>
      {height > 0 ? (
        <FlatList
          ref={listRef}
          data={show.episodes}
          extraData={`${index}-${focused}-${sheet}-${finished}-${speed}-${muted}-${wallet.captions}-${locked}`}
          keyExtractor={(item) => item.id}
          pagingEnabled
          scrollEnabled={!adRunning}
          showsVerticalScrollIndicator={false}
          decelerationRate="fast"
          initialScrollIndex={initialIndex}
          windowSize={3}
          initialNumToRender={1}
          maxToRenderPerBatch={2}
          getItemLayout={(_, itemIndex) => ({ length: height, offset: height * itemIndex, index: itemIndex })}
          onScroll={(event) => noteOffset(event.nativeEvent.contentOffset.y)}
          onMomentumScrollEnd={(event) => {
            if (settleTimer.current) clearTimeout(settleTimer.current);
            applyOffset(event.nativeEvent.contentOffset.y);
          }}
          renderItem={({ item, index: itemIndex }) => (
            <ShortPage
              show={show}
              episode={item}
              customerId={wallet.customerId}
              height={height}
              near={Math.abs(itemIndex - index) <= 1}
              active={focused && !sheet && !finished && !quizOpen && itemIndex === index && wallet.canWatch(show, item)}
              startAt={itemIndex === initialIndex ? initialStart : 0}
              playbackRate={speed}
              locked={!wallet.canWatch(show, item)}
              muted={muted}
              captions={wallet.captions}
              onChromeVisible={itemIndex === index ? setChromeOn : undefined}
              trackProgress
              bottomInset={insets.bottom}
              onEpisodes={() => setSheet(true)}
              onEnded={() => {
                if (itemIndex !== index) return;
                const first = wallet.noteFinished(item.id);
                if (first && !wallet.taste.completed && !quizPromptDismissed()) {
                  setQuizOpen(true);
                  return;
                }
                goNext(itemIndex);
              }}
              info={<EpisodeInfo show={show} episode={item} onOpenSheet={() => setSheet(true)} />}
            />
          )}
        />
      ) : null}

      {locked && !paywallVisible ? (
        <View pointerEvents="box-none" style={styles.lockOverlay}>
          <View pointerEvents="box-none" style={styles.lockCard}>
            <Icon name="lock" size={28} color={colors.gold} />
            <Text style={styles.lockTitle}>פרק {current.number} נעול</Text>
            <Text style={styles.lockBody}>{episodeCoinPrice} מטבעות · יש לך {wallet.coins}</Text>
            <Pressable onPress={() => setPaywallFor(current.id)} style={styles.finaleButton}>
              <Text style={styles.finaleButtonText}>
                {wallet.coins >= episodeCoinPrice ? `שלמו ${episodeCoinPrice} מטבעות` : 'השיגו מטבעות או הפעילו מנוי'}
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      <View
        pointerEvents={chromeOn ? 'auto' : 'none'}
        style={[styles.top, { paddingTop: insets.top + 6, opacity: chromeOn ? 1 : 0 }]}>
        <Pressable onPress={goBack} hitSlop={10} style={styles.topButton}>
          <Icon name="back" size={20} color={colors.text} />
        </Pressable>
        <View style={styles.topCopy}>
          <Text style={styles.topTitle} numberOfLines={1}>
            {show.title}
          </Text>
          <Text style={styles.topMeta}>
            Episode {current.number} of {show.episodes.length}
          </Text>
        </View>
        <Pressable onPress={() => setMuted((value) => !value)} style={styles.topButton}>
          <Icon name={muted ? 'mute' : 'volume'} size={18} color={colors.text} />
        </Pressable>
        <Pressable onPress={() => wallet.setPref({ captions: !wallet.captions })} style={styles.topButton}>
          <Icon name="captions" size={18} color={wallet.captions ? colors.accent : colors.text} />
        </Pressable>
        <Pressable
          onPress={() => setSpeed(speeds[(speeds.indexOf(speed) + 1) % speeds.length])}
          style={styles.speed}>
          <Text style={styles.speedText}>{speed}x</Text>
        </Pressable>
      </View>

      {justUnlocked ? (
        <View pointerEvents="none" style={styles.unlocked}>
          <Text style={styles.unlockedText}>Unlocked</Text>
        </View>
      ) : null}

      {finished ? (
        <View style={styles.finale}>
          <Poster show={show} showBadge={false} showMeta={false} style={styles.finalePoster} />
          <Text style={styles.finaleTitle}>You finished {show.title}</Text>
          <Text style={styles.finaleBody}>All {show.episodes.length} episodes watched</Text>
          <Pressable onPress={() => jumpTo(0, false)} style={styles.finaleButton}>
            <Text style={styles.finaleButtonText}>Watch again from the start</Text>
          </Pressable>
          <Pressable onPress={goBack}>
            <Text style={styles.accentText}>Go back</Text>
          </Pressable>
        </View>
      ) : null}

      <EpisodeSheet
        show={show}
        visible={sheet}
        currentNumber={current.number}
        onClose={() => setSheet(false)}
        onSelect={(episode) => jumpTo(episode.number - 1, false)}
      />
      <PaywallSheet
        show={show}
        episode={current}
        visible={paywallVisible}
        onClose={() => {
          if (adRunning) return;
          setPaywallFor(null);
        }}
        onAdActive={setAdRunning}
        onUnlocked={() => {
          setPaywallFor(null);
          setJustUnlocked(true);
        }}
      />
      <QuizPrompt
        visible={quizOpen}
        onSkip={() => {
          dismissQuizPrompt();
          setQuizOpen(false);
          goNext(index);
        }}
        onStart={() => {
          dismissQuizPrompt();
          setQuizOpen(false);
          goNext(index);
          router.push('/preferences');
        }}
      />
    </View>
  );
}

function EpisodeInfo({
  show,
  episode,
  onOpenSheet,
}: {
  show: Series;
  episode: Episode;
  onOpenSheet: () => void;
}) {
  return (
    <View>
      <Text style={styles.episodeTitle}>
        Ep. {episode.number} · {episode.title}
      </Text>
      <Text style={styles.episodeBody} numberOfLines={2}>
        {show.tagline}
      </Text>
      <Pressable
        onPress={onOpenSheet}
        style={({ pressed }) => [styles.pick, pressed && styles.pressed]}>
        <Icon name="episodes" size={15} color={colors.text} />
        <Text style={styles.pickText}>Choose episode · {show.episodes.length} episodes</Text>
        <Icon name="up" size={14} color={colors.text} />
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
    zIndex: 3,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
  },
  topButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topCopy: {
    flex: 1,
  },
  topTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '800',
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowRadius: 6,
  },
  topMeta: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 12,
    fontWeight: '600',
  },
  speed: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    backgroundColor: 'rgba(0,0,0,0.35)',
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  speedText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '800',
  },
  episodeTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '900',
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowRadius: 8,
  },
  episodeBody: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
  },
  pick: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  pickText: {
    flex: 1,
    color: colors.text,
    fontSize: 13,
    fontWeight: '800',
  },
  finale: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.88)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 24,
  },
  finalePoster: {
    width: 120,
    height: 170,
    marginBottom: 8,
  },
  finaleTitle: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '900',
    textAlign: 'center',
  },
  finaleBody: {
    color: colors.muted,
    fontSize: 14,
  },
  finaleButton: {
    marginTop: 8,
    backgroundColor: colors.accent,
    borderRadius: 999,
    paddingHorizontal: 26,
    paddingVertical: 13,
  },
  finaleButtonText: {
    color: colors.onAccent,
    fontSize: 15,
    fontWeight: '800',
  },
  missing: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  missingText: {
    color: colors.text,
    fontSize: 18,
  },
  accentText: {
    color: colors.accent,
    fontSize: 15,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.75,
  },
  lockOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    zIndex: 1,
  },
  lockCard: {
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(0,0,0,0.72)',
    borderRadius: 16,
    paddingHorizontal: 22,
    paddingVertical: 18,
  },
  lockTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '900',
  },
  lockBody: {
    color: colors.muted,
    fontSize: 14,
  },
  unlocked: {
    position: 'absolute',
    top: '42%',
    alignSelf: 'center',
    backgroundColor: 'rgba(0,0,0,0.72)',
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  unlockedText: {
    color: colors.gold,
    fontSize: 16,
    fontWeight: '900',
  },
});
