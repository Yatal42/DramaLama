import Hls from 'hls.js';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

type StatusName = 'idle' | 'loading' | 'readyToPlay' | 'error';

type PlayerEvent =
  | { type: 'playingChange'; isPlaying: boolean }
  | { type: 'timeUpdate'; currentTime: number }
  | { type: 'sourceLoad'; duration: number }
  | { type: 'statusChange'; status: StatusName }
  | { type: 'playToEnd' };

type Listener = (payload: {
  isPlaying?: boolean;
  currentTime?: number;
  duration?: number;
  status?: StatusName;
}) => void;

export class WebEpisodePlayer {
  src: string | null;
  loop = false;
  private video: HTMLVideoElement | null = null;
  private hls: Hls | null = null;
  private usingHls = false;
  private listeners = new Map<string, Set<Listener>>();
  private timer: ReturnType<typeof setInterval> | null = null;
  private tickSec = 0;
  private rate = 1;
  private mute = false;
  private wantPlay = false;
  private pendingSeek: number | null = null;
  private posterUrl: string | null = null;
  private resumeOnGesture: (() => void) | null = null;
  private onPlay = () => {
    this.emit('playingChange', { isPlaying: true });
  };
  private onPause = () => {
    this.emit('playingChange', { isPlaying: false });
  };
  private onEnded = () => {
    this.emit('playToEnd', {});
  };
  private onMeta = () => {
    const duration = this.video?.duration ?? 0;
    if (duration > 0) this.emit('sourceLoad', { duration });
    if (this.pendingSeek != null && this.video) {
      this.video.currentTime = this.pendingSeek;
      this.pendingSeek = null;
    }
  };
  private onCanPlay = () => {
    this.emit('statusChange', { status: 'readyToPlay' });
    if (this.wantPlay) void this.video?.play().catch(() => {});
  };
  private onError = () => {
    if (this.usingHls) return;
    this.emit('statusChange', { status: 'error' });
  };

  constructor(source: string) {
    this.src = source;
  }

  get currentTime() {
    return this.video?.currentTime ?? 0;
  }

  set currentTime(value: number) {
    if (this.video && this.video.readyState >= 1) this.video.currentTime = value;
    else this.pendingSeek = value;
  }

  get duration() {
    const value = this.video?.duration ?? 0;
    return Number.isFinite(value) ? value : 0;
  }

  get playbackRate() {
    return this.rate;
  }

  set playbackRate(value: number) {
    this.rate = value;
    if (this.video) this.video.playbackRate = value;
  }

  get poster() {
    return this.posterUrl;
  }

  set poster(value: string | null) {
    this.posterUrl = value;
    if (this.video && value) this.video.poster = value;
  }

  get muted() {
    return this.mute;
  }

  set muted(value: boolean) {
    this.mute = value;
    if (this.video) this.video.muted = value;
  }

  get timeUpdateEventInterval() {
    return this.tickSec;
  }

  set timeUpdateEventInterval(value: number) {
    this.tickSec = value;
    this.restartTimer();
  }

  addListener(event: PlayerEvent['type'], listener: Listener) {
    const set = this.listeners.get(event) ?? new Set();
    set.add(listener);
    this.listeners.set(event, set);
    return {
      remove: () => {
        set.delete(listener);
      },
    };
  }

  play() {
    this.wantPlay = true;
    this.tryPlay();
  }

  pause() {
    this.wantPlay = false;
    this.clearResume();
    this.video?.pause();
  }

  replace(source: string) {
    this.src = source;
    this.open(source);
    this.play();
  }

  mount(video: HTMLVideoElement) {
    this.unmount();
    this.video = video;
    video.playsInline = true;
    video.loop = this.loop;
    video.muted = this.mute;
    video.playbackRate = this.rate;
    if (this.posterUrl) video.poster = this.posterUrl;
    video.addEventListener('play', this.onPlay);
    video.addEventListener('pause', this.onPause);
    video.addEventListener('ended', this.onEnded);
    video.addEventListener('loadedmetadata', this.onMeta);
    video.addEventListener('canplay', this.onCanPlay);
    video.addEventListener('error', this.onError);
    this.restartTimer();
    if (this.src) this.open(this.src);
  }

  unmount() {
    const video = this.video;
    if (video) {
      video.removeEventListener('play', this.onPlay);
      video.removeEventListener('pause', this.onPause);
      video.removeEventListener('ended', this.onEnded);
      video.removeEventListener('loadedmetadata', this.onMeta);
      video.removeEventListener('canplay', this.onCanPlay);
      video.removeEventListener('error', this.onError);
    }
    this.hls?.destroy();
    this.hls = null;
    this.usingHls = false;
    this.video = null;
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.clearResume();
  }

  private tryPlay() {
    const video = this.video;
    if (!video || !this.wantPlay) return;
    void video.play().catch(() => {
      if (!this.wantPlay || this.resumeOnGesture) return;
      this.resumeOnGesture = () => {
        this.resumeOnGesture = null;
        if (this.wantPlay) this.tryPlay();
      };
      document.addEventListener('pointerdown', this.resumeOnGesture, { once: true });
    });
  }

  private clearResume() {
    if (!this.resumeOnGesture) return;
    document.removeEventListener('pointerdown', this.resumeOnGesture);
    this.resumeOnGesture = null;
  }

  private open(url: string) {
    const video = this.video;
    if (!video) return;
    this.hls?.destroy();
    this.hls = null;
    this.usingHls = false;
    this.emit('statusChange', { status: 'loading' });
    const playlist = url.includes('.m3u8');
    if (playlist && Hls.isSupported()) {
      const hls = new Hls({
        startLevel: 0,
        capLevelToPlayerSize: true,
      });
      this.hls = hls;
      this.usingHls = true;
      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (!data.fatal) return;
        this.emit('statusChange', { status: 'error' });
      });
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        this.emit('statusChange', { status: 'readyToPlay' });
        if (this.wantPlay) this.tryPlay();
      });
      hls.loadSource(url);
      hls.attachMedia(video);
      return;
    }
    video.src = url;
  }

  private restartTimer() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    if (this.tickSec <= 0) return;
    this.timer = setInterval(() => {
      this.emit('timeUpdate', { currentTime: this.currentTime });
    }, this.tickSec * 1000);
  }

  private emit(event: PlayerEvent['type'], payload: Parameters<Listener>[0]) {
    this.listeners.get(event)?.forEach((listener) => listener(payload));
  }
}

export function useVideoPlayer(source: string, setup?: (player: WebEpisodePlayer) => void) {
  const [player] = useState(() => {
    const created = new WebEpisodePlayer(source);
    setup?.(created);
    return created;
  });
  return player;
}

export function VideoView({
  player,
  style,
  contentFit = 'cover',
  nativeControls = false,
  onFirstFrameRender,
}: {
  player?: WebEpisodePlayer | null;
  style?: StyleProp<ViewStyle>;
  contentFit?: 'contain' | 'cover' | 'fill';
  nativeControls?: boolean;
  surfaceType?: string;
  playsInline?: boolean;
  onFirstFrameRender?: () => void;
}) {
  const ref = useRef<HTMLVideoElement | null>(null);
  const onFirstRef = useRef(onFirstFrameRender);
  useEffect(() => {
    onFirstRef.current = onFirstFrameRender;
  }, [onFirstFrameRender]);
  useEffect(() => {
    const video = ref.current;
    if (!video || !player) return;
    const onPlaying = () => onFirstRef.current?.();
    video.addEventListener('playing', onPlaying);
    player.mount(video);
    return () => {
      video.removeEventListener('playing', onPlaying);
      player.unmount();
    };
  }, [player]);
  const flat = StyleSheet.flatten(style);
  return (
    <video
      ref={ref}
      playsInline
      controls={nativeControls}
      style={{
        ...(flat as object),
        objectFit: contentFit,
      }}
    />
  );
}
