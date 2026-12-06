import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react';
import { Animated, Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { ActionRail } from '@/components/ActionRail';
import { useVideoPlayer, VideoView } from '@/components/episodePlayer';
import { CommentSheet } from '@/components/CommentSheet';
import { Icon } from '@/components/Icon';
import { colors, gradients } from '@/constants/theme';
import { useCommunity } from '@/context/Community';
import { usePlayback } from '@/context/Playback';
import type { Episode, Series } from '@/data/catalog';
import { totalComments } from '@/data/comments';
import { track } from '@/lib/analytics';
import { apiEnabled } from '@/lib/apiConfig';
import { openingStill } from '@/lib/openingStill';
import { posterUri } from '@/lib/posters';
import { loadPlaybackUrl, peekPlaybackUrl } from '@/lib/preloadPlayback';

type ShortPageProps = {
  show: Series;
  episode: Episode;
  height: number;
  near: boolean;
  active: boolean;
  startAt?: number;
  loop?: boolean;
  playbackRate?: number;
  trackProgress?: boolean;
  bottomInset?: number;
  locked?: boolean;
  muted?: boolean;
  captions?: boolean;
  customerId?: string;
  info: ReactNode;
  onEpisodes: () => void;
  onEnded?: () => void;
  onChromeVisible?: (visible: boolean) => void;
  onProgress?: (positionSec: number) => void;
};

const chromeIdleMs = 10_000;

function usePlaybackSource(episodeId: string, fallback: string, enabled: boolean) {
  const [fetched, setFetched] = useState<{ id: string; url: string | null } | null>(null);
  useEffect(() => {
    if (!apiEnabled || !enabled || peekPlaybackUrl(episodeId)) return;
    let cancelled = false;
    void loadPlaybackUrl(episodeId).then((next) => {
      if (!cancelled) setFetched({ id: episodeId, url: next });
    });
    return () => {
      cancelled = true;
    };
  }, [enabled, episodeId]);
  if (!apiEnabled) return fallback;
  if (!enabled) return null;
  const cached = peekPlaybackUrl(episodeId);
  if (cached) return cached;
  return fetched?.id === episodeId ? fetched.url : null;
}

export function ShortPage(props: ShortPageProps) {
  const source = usePlaybackSource(props.episode.id, props.episode.videoUrl, props.near && !props.locked);
  const still = openingStill({ episodePoster: props.episode.poster, seriesPoster: posterUri(props.show) });
  if (!props.near || props.locked || !source) {
    return (
      <View style={[styles.page, { height: props.height, backgroundColor: props.show.accent }]}>
        <OpeningStill uri={still} />
      </View>
    );
  }
  return <ShortPlayer key={source} {...props} source={source} still={still} />;
}

function ShortPlayer({
  show,
  episode,
  source,
  height,
  active,
  startAt = 0,
  loop = false,
  playbackRate = 1,
  trackProgress = false,
  bottomInset = 0,
  muted = false,
  captions = false,
  customerId,
  info,
  onEpisodes,
  onEnded,
  onChromeVisible,
  onProgress,
  still,
}: ShortPageProps & { source: string; still: string | null }) {
  const { markProgress } = usePlayback();
  const community = useCommunity();
  const commentTotal = totalComments(episode.id, community.count(episode.id));
  const player = useVideoPlayer(source, (instance) => {
    instance.timeUpdateEventInterval = 0.25;
    instance.loop = loop;
    applyOpening(instance, still);
    applyFastStart(instance);
  });
  const [playing, setPlaying] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [pictureIn, setPictureIn] = useState(false);
  const [failed, setFailed] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(episode.durationSec);
  const [trackWidth, setTrackWidth] = useState(1);
  const [wasActive, setWasActive] = useState(active);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [chromeHidden, setChromeHidden] = useState(false);
  const [chromeEpoch, setChromeEpoch] = useState(0);
  const [chromeOpacity] = useState(() => new Animated.Value(1));
  const chromeSession = `${episode.id}:${active}:${playing}:${commentsOpen}`;
  const [trackedSession, setTrackedSession] = useState(chromeSession);
  if (trackedSession !== chromeSession) {
    setTrackedSession(chromeSession);
    setChromeHidden(false);
  }
  const chrome = !chromeHidden;
  const startedRef = useRef(false);
  const playbackLogged = useRef(false);
  const completed = useRef(false);
  const handleEnded = useEffectEvent(() => onEnded?.());
  const noteStart = useEffectEvent(() => {
    if (!active || playbackLogged.current) return;
    playbackLogged.current = true;
    track('episode_start', {
      series_id: show.id,
      episode_id: episode.id,
      ...(customerId ? { customerId } : {}),
    });
  });
  const noteComplete = useEffectEvent(() => {
    if (loop || completed.current) return;
    completed.current = true;
    track('episode_complete', {
      series_id: show.id,
      episode_id: episode.id,
      ...(customerId ? { customerId } : {}),
    });
  });
  const noteDrop = useEffectEvent(() => {
    if (!playbackLogged.current || completed.current) return;
    const raw = player.currentTime;
    track('episode_drop', {
      series_id: show.id,
      episode_id: episode.id,
      second: Number.isFinite(raw) ? Math.max(0, Math.round(raw)) : 0,
      ...(customerId ? { customerId } : {}),
    });
  });
  const reportChrome = useEffectEvent((visible: boolean) => onChromeVisible?.(visible));
  const reportProgress = useEffectEvent((positionSec: number) => {
    if (!active) return;
    onProgress?.(positionSec);
  });

  if (active !== wasActive) {
    setWasActive(active);
    setUserPaused(false);
  }

  useEffect(() => {
    const subs = [
      player.addListener('playingChange', ({ isPlaying }) => {
        setPlaying(isPlaying);
        if (isPlaying) {
          setPictureIn(true);
          noteStart();
        }
      }),
      player.addListener('timeUpdate', ({ currentTime }) => {
        setPosition(currentTime);
        reportProgress(currentTime);
      }),
      player.addListener('sourceLoad', ({ duration: loaded }) => {
        if (loaded > 0) setDuration(loaded);
      }),
      player.addListener('statusChange', ({ status }) => {
        setFailed(status === 'error');
      }),
      player.addListener('playToEnd', () => {
        noteComplete();
        handleEnded();
      }),
    ];
    return () => subs.forEach((sub) => sub.remove());
  }, [player]);

  useEffect(() => {
    if (!pictureIn) return;
    liftFastStart(player);
  }, [pictureIn, player]);

  useEffect(() => {
    setRate(player, playbackRate);
  }, [player, playbackRate]);

  useEffect(() => {
    setMuted(player, muted);
  }, [player, muted]);

  useEffect(() => {
    if (active) {
      if (!startedRef.current) {
        startedRef.current = true;
        if (startAt > 1) seek(player, startAt);
      } else if (player.duration > 0 && player.currentTime >= player.duration - 0.3) {
        seek(player, 0);
      }
      player.play();
    } else {
      player.pause();
    }
  }, [active, player, startAt]);

  useEffect(() => {
    if (!active) return;
    let armed = false;
    const handle = setTimeout(() => {
      armed = true;
    }, 0);
    return () => {
      clearTimeout(handle);
      if (!armed) return;
      noteDrop();
      playbackLogged.current = false;
      completed.current = false;
    };
  }, [active]);

  useEffect(() => {
    Animated.timing(chromeOpacity, {
      toValue: chrome ? 1 : 0,
      duration: 280,
      useNativeDriver: true,
    }).start();
  }, [chrome, chromeOpacity]);

  useEffect(() => {
    if (!active) return;
    reportChrome(chrome);
  }, [active, chrome]);

  useEffect(() => {
    if (!active || !playing || commentsOpen || chromeHidden) return;
    const handle = setTimeout(() => setChromeHidden(true), chromeIdleMs);
    return () => clearTimeout(handle);
  }, [active, playing, commentsOpen, chromeHidden, chromeEpoch, episode.id]);

  useEffect(() => {
    if (!trackProgress || !active || !playing) return;
    const handle = setInterval(() => {
      markProgress(show.id, episode.id, player.currentTime);
    }, 2000);
    return () => {
      clearInterval(handle);
      markProgress(show.id, episode.id, player.currentTime);
    };
  }, [active, episode.id, markProgress, player, playing, show.id, trackProgress]);

  const ratio = duration > 0 ? Math.min(1, position / duration) : 0;

  return (
    <View style={[styles.page, { height }]}>
      <Pressable
        style={styles.fill}
        onPress={() => {
          if (!chrome) {
            setChromeHidden(false);
            setChromeEpoch((value) => value + 1);
            return;
          }
          if (playing) {
            setUserPaused(true);
            player.pause();
          } else {
            setUserPaused(false);
            player.play();
          }
        }}>
        <VideoView
          player={player}
          style={styles.video}
          contentFit="cover"
          nativeControls={false}
          playsInline
          surfaceType="textureView"
          onFirstFrameRender={() => setPictureIn(true)}
        />
      </Pressable>

      {still && !pictureIn ? <OpeningStill uri={still} /> : null}

      <Animated.View pointerEvents="none" style={[styles.topFade, { opacity: chromeOpacity }]}>
        <LinearGradient colors={gradients.topFade} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <Animated.View pointerEvents="none" style={[styles.bottomFade, { opacity: chromeOpacity }]}>
        <LinearGradient colors={gradients.bottomFade} style={StyleSheet.absoluteFill} />
      </Animated.View>

      {userPaused && !playing ? (
        <View pointerEvents="none" style={styles.center}>
          <View style={styles.bigPlay}>
            <Icon name="play" size={34} color={colors.text} />
          </View>
        </View>
      ) : null}

      {failed ? (
        <View style={styles.center}>
          <Text style={styles.failText}>Couldn&apos;t play this episode</Text>
          <Pressable
            onPress={() => {
              setFailed(false);
              player.replace(source);
              player.play();
            }}
            style={styles.retry}>
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      ) : null}

      <Animated.View
        pointerEvents={chrome ? 'box-none' : 'none'}
        onTouchStart={() => {
          if (chrome) setChromeEpoch((value) => value + 1);
        }}
        style={[styles.overlay, { paddingBottom: bottomInset + 14, opacity: chromeOpacity }]}>
        <View pointerEvents="box-none" style={styles.overlayRow}>
          <View pointerEvents="box-none" style={styles.info}>
            {info}
          </View>
          <ActionRail
            show={show}
            episode={episode}
            customerId={customerId}
            commentTotal={commentTotal}
            onEpisodes={onEpisodes}
            onComments={() => setCommentsOpen(true)}
          />
        </View>
        {captions ? (
          <View style={styles.caption}>
            <Text style={styles.captionText}>{episode.title}</Text>
          </View>
        ) : null}
        <Pressable
          onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)}
          onPress={(event) => {
            if (duration <= 0) return;
            const fromLeft = event.nativeEvent.locationX / trackWidth;
            const next = Math.max(0, Math.min(1, fromLeft)) * duration;
            seek(player, next);
            setPosition(next);
          }}
          hitSlop={{ top: 10, bottom: 10 }}
          style={styles.trackHit}>
          <View style={styles.track}>
            <View style={[styles.trackFill, { width: `${ratio * 100}%` }]} />
          </View>
        </Pressable>
      </Animated.View>

      <CommentSheet episode={episode} seriesId={show.id} visible={commentsOpen} onClose={() => setCommentsOpen(false)} />
    </View>
  );
}

function OpeningStill({ uri }: { uri: string | null }) {
  if (!uri) return null;
  return (
    <View pointerEvents="none" style={styles.fill} testID="opening-still">
      <Image source={{ uri }} style={styles.fill} resizeMode="cover" accessibilityLabel="Opening image" />
    </View>
  );
}

function applyOpening(instance: object, uri: string | null) {
  if (!uri || !('poster' in instance)) return;
  (instance as { poster: string }).poster = uri;
}

function applyFastStart(instance: object) {
  if (!('maxResolution' in instance)) return;
  (instance as { maxResolution: { width: number; height: number } | null }).maxResolution = {
    width: 1,
    height: 1,
  };
}

function liftFastStart(instance: object) {
  if (!('maxResolution' in instance)) return;
  (instance as { maxResolution: null }).maxResolution = null;
}

function seek(target: { currentTime: number }, time: number) {
  target.currentTime = time;
}

function setRate(target: { playbackRate: number }, rate: number) {
  target.playbackRate = rate;
}

function setMuted(target: { muted: boolean }, value: boolean) {
  target.muted = value;
}

const styles = StyleSheet.create({
  page: {
    width: '100%',
    backgroundColor: '#000',
    overflow: 'hidden',
  },
  fill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  video: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  topFade: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 140,
  },
  bottomFade: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 320,
  },
  center: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  bigPlay: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: 'rgba(14,7,10,0.45)',
    borderWidth: 1,
    borderColor: 'rgba(255,244,240,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.accent,
    shadowOpacity: 0.45,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 0 },
  },
  failText: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
  },
  retry: {
    backgroundColor: colors.accent,
    borderRadius: 999,
    paddingHorizontal: 22,
    paddingVertical: 10,
  },
  retryText: {
    color: colors.onAccent,
    fontWeight: '800',
  },
  overlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 12,
  },
  overlayRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 12,
  },
  info: {
    flex: 1,
  },
  trackHit: {
    marginTop: 14,
    paddingVertical: 6,
  },
  track: {
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.22)',
    overflow: 'hidden',
    flexDirection: 'row',
  },
  trackFill: {
    height: '100%',
    backgroundColor: colors.accent,
  },
  caption: {
    alignSelf: 'center',
    marginTop: 8,
    backgroundColor: 'rgba(14,7,10,0.72)',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,244,240,0.12)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    maxWidth: '90%',
  },
  captionText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
});
