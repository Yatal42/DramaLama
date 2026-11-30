import { LinearGradient } from 'expo-linear-gradient';
import { useVideoPlayer, VideoView, type VideoPlayer } from 'expo-video';
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { ActionRail } from '@/components/ActionRail';
import { CommentSheet } from '@/components/CommentSheet';
import { Icon } from '@/components/Icon';
import { Poster } from '@/components/Poster';
import { colors, gradients } from '@/constants/theme';
import { useCommunity } from '@/context/Community';
import { usePlayback } from '@/context/Playback';
import type { Episode, Series } from '@/data/catalog';
import { totalComments } from '@/data/comments';
import { fetchPlayback } from '@/lib/api';
import { apiEnabled } from '@/lib/apiConfig';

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
  info: ReactNode;
  onEpisodes: () => void;
  onEnded?: () => void;
};

function usePlaybackSource(episodeId: string, fallback: string, enabled: boolean) {
  const [url, setUrl] = useState<string | null>(apiEnabled ? null : fallback);
  useEffect(() => {
    if (!apiEnabled) return;
    let cancelled = false;
    setUrl(null);
    if (!enabled) return () => {
      cancelled = true;
    };
    fetchPlayback(episodeId)
      .then((result) => {
        if (cancelled) return;
        if (result?.status === 'ready' && result.url) setUrl(result.url);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [enabled, episodeId]);
  return apiEnabled ? url : fallback;
}

export function ShortPage(props: ShortPageProps) {
  const source = usePlaybackSource(props.episode.id, props.episode.videoUrl, props.near && !props.locked);
  if (!props.near || props.locked || !source) {
    return (
      <View style={[styles.page, { height: props.height }]}>
        <Poster show={props.show} radius={0} showBadge={false} showMeta={false} style={styles.fill} />
      </View>
    );
  }
  return <ShortPlayer key={source} {...props} source={source} />;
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
  info,
  onEpisodes,
  onEnded,
}: ShortPageProps & { source: string }) {
  const { markProgress } = usePlayback();
  const community = useCommunity();
  const commentTotal = totalComments(episode.id, community.count(episode.id));
  const player = useVideoPlayer(source, (instance) => {
    instance.timeUpdateEventInterval = 0.25;
    instance.loop = loop;
  });
  const [playing, setPlaying] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(episode.durationSec);
  const [trackWidth, setTrackWidth] = useState(1);
  const [wasActive, setWasActive] = useState(active);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const startedRef = useRef(false);
  const handleEnded = useEffectEvent(() => onEnded?.());

  if (active !== wasActive) {
    setWasActive(active);
    setUserPaused(false);
  }

  useEffect(() => {
    const subs = [
      player.addListener('playingChange', ({ isPlaying }) => setPlaying(isPlaying)),
      player.addListener('timeUpdate', ({ currentTime }) => setPosition(currentTime)),
      player.addListener('sourceLoad', ({ duration: loaded }) => {
        if (loaded > 0) setDuration(loaded);
      }),
      player.addListener('statusChange', ({ status }) => {
        setLoading(status === 'loading');
        setFailed(status === 'error');
      }),
      player.addListener('playToEnd', () => handleEnded()),
    ];
    return () => subs.forEach((sub) => sub.remove());
  }, [player]);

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
          surfaceType="textureView"
        />
      </Pressable>

      <LinearGradient pointerEvents="none" colors={gradients.topFade} style={styles.topFade} />
      <LinearGradient pointerEvents="none" colors={gradients.bottomFade} style={styles.bottomFade} />

      {active && loading && !failed ? (
        <View pointerEvents="none" style={styles.center}>
          <ActivityIndicator color={colors.text} size="large" />
        </View>
      ) : null}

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
              player.replace(episode.videoUrl);
              player.play();
            }}
            style={styles.retry}>
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      ) : null}

      <View pointerEvents="box-none" style={[styles.overlay, { paddingBottom: bottomInset + 14 }]}>
        <View pointerEvents="box-none" style={styles.overlayRow}>
          <View pointerEvents="box-none" style={styles.info}>
            {info}
          </View>
          <ActionRail
            show={show}
            episode={episode}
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
      </View>

      <CommentSheet episode={episode} visible={commentsOpen} onClose={() => setCommentsOpen(false)} />
    </View>
  );
}

function seek(target: VideoPlayer, time: number) {
  target.currentTime = time;
}

function setRate(target: VideoPlayer, rate: number) {
  target.playbackRate = rate;
}

function setMuted(target: VideoPlayer, value: boolean) {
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
