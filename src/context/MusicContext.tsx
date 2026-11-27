import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { audioEngine } from '../audio/engine';
import {
  ACCENT_THEMES,
  ALBUMS,
  CURATED_MIXES,
  DEFAULT_SPEED_DIAL_IDS,
  EQ_PRESETS,
  getTrackById,
  TRACKS,
} from '../data/catalog';
import {
  AccentThemeId,
  AppearanceMode,
  AudioQuality,
  EQPresetId,
  Playlist,
  PlayerStyle,
  SleepTimerState,
  SpeedDialStyle,
  Track,
} from '../types/music';

export type MainTab = 'home' | 'search' | 'library' | 'settings';

export type DetailView =
  | { type: 'album'; id: string }
  | { type: 'artist'; id: string }
  | { type: 'playlist'; id: string }
  | { type: 'mix'; id: string }
  | { type: 'liked' }
  | { type: 'downloads' }
  | { type: 'recents' }
  | null;

export type RepeatMode = 'off' | 'all' | 'one';

interface PersistedState {
  recentlyPlayed: string[];
  pinnedSpeedDialIds: string[];
  likedIds: string[];
  followedArtistIds: string[];
  downloadedMap: Record<string, AudioQuality>;
  playlists: Playlist[];
  recentSearches: string[];
  appearance: AppearanceMode;
  accentTheme: AccentThemeId;
  downloadQuality: AudioQuality;
  streamingQuality: AudioQuality;
  crossfadeSec: number;
  gapless: boolean;
  normalizeVolume: boolean;
  autoplayRadio: boolean;
  eqPresetId: EQPresetId;
  eqGains: [number, number, number, number, number];
  volume: number;
  speedDialStyle: SpeedDialStyle;
  playerStyle: PlayerStyle;
}

const STORAGE_KEY = 'still_streaming_v3';

const VALID_TRACK_IDS = new Set(TRACKS.map((t) => t.id));

const DEFAULT_PLAYLISTS: Playlist[] = [
  {
    id: 'pl-vice-nights',
    name: 'Vice Nights',
    description: 'GTA VI soundtrack cuts & late-night alt-R&B',
    trackIds: ['t-flower-hurricane', 't-fast-emotion', 't-wherever-you-are', 't-die-for-me'],
    colors: ['#ec4899', '#3b82f6'],
    createdAt: Date.now() - 86400000 * 3,
  },
  {
    id: 'pl-midnight-pop',
    name: 'Midnight Drive',
    description: 'Pop anthems, UK garage & warm indie favorites',
    trackIds: ['t-those-eyes', 't-break-free', 't-illegal', 't-we-found-love'],
    colors: ['#6366f1', '#f59e0b'],
    createdAt: Date.now() - 86400000,
  },
];

function loadPersisted(): PersistedState {
  const fallback: PersistedState = {
    recentlyPlayed: DEFAULT_SPEED_DIAL_IDS,
    pinnedSpeedDialIds: [],
    likedIds: ['t-flower-hurricane', 't-wherever-you-are', 't-those-eyes', 't-we-found-love'],
    followedArtistIds: ['gta-vi', 'chase-atlantic', 'pinkpantheress', 'rihanna'],
    downloadedMap: { 't-flower-hurricane': 320, 't-wherever-you-are': 320, 't-those-eyes': 320 },
    playlists: DEFAULT_PLAYLISTS,
    recentSearches: ['Chase Atlantic', 'GTA VI', 'Those Eyes'],
    appearance: 'system',
    accentTheme: 'auto',
    downloadQuality: 320,
    streamingQuality: 320,
    crossfadeSec: 3,
    gapless: true,
    normalizeVolume: true,
    autoplayRadio: true,
    eqPresetId: 'flat',
    eqGains: [0, 0, 0, 0, 0],
    volume: 0.72,
    speedDialStyle: 'wheel',
    playerStyle: 'default',
  };

  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const cleanRecents = Array.isArray(parsed.recentlyPlayed)
      ? parsed.recentlyPlayed.filter((id) => VALID_TRACK_IDS.has(id))
      : [];
    return {
      ...fallback,
      ...parsed,
      recentlyPlayed: cleanRecents.length > 0 ? cleanRecents : fallback.recentlyPlayed,
      likedIds: Array.isArray(parsed.likedIds)
        ? parsed.likedIds.filter((id) => VALID_TRACK_IDS.has(id))
        : fallback.likedIds,
      pinnedSpeedDialIds: Array.isArray(parsed.pinnedSpeedDialIds)
        ? parsed.pinnedSpeedDialIds.filter((id) => VALID_TRACK_IDS.has(id))
        : fallback.pinnedSpeedDialIds,
      playlists: Array.isArray(parsed.playlists) ? parsed.playlists : fallback.playlists,
    };
  } catch {
    return fallback;
  }
}

interface MusicContextValue {
  // Navigation
  activeTab: MainTab;
  setActiveTab: (tab: MainTab) => void;
  detailView: DetailView;
  setDetailView: (view: DetailView) => void;
  nowPlayingOpen: boolean;
  setNowPlayingOpen: (open: boolean) => void;

  // Player state
  currentTrack: Track;
  isPlaying: boolean;
  position: number;
  playableDuration: number;
  queue: string[];
  queueIndex: number;
  shuffle: boolean;
  repeat: RepeatMode;
  volume: number;

  // Player actions
  togglePlay: () => void;
  playTrack: (trackId: string, newQueue?: string[]) => void;
  playCollection: (trackIds: string[], startIndex?: number, shuffleStart?: boolean) => void;
  nextTrack: () => void;
  prevTrack: () => void;
  seekTo: (seconds: number) => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  setVolume: (val: number) => void;
  addToQueue: (trackId: string) => void;
  playNextInQueue: (trackId: string) => void;
  removeFromQueue: (index: number) => void;
  jumpToQueueIndex: (index: number) => void;

  // Speed dial & recents
  recentlyPlayed: string[];
  speedDialTracks: Track[];
  pinnedSpeedDialIds: string[];
  togglePinSpeedDial: (trackId: string) => void;

  // Library & playlists
  likedIds: string[];
  toggleLike: (trackId: string) => void;
  followedArtistIds: string[];
  toggleFollowArtist: (artistId: string) => void;
  downloadedMap: Record<string, AudioQuality>;
  downloadingIds: string[];
  downloadTrack: (trackId: string) => void;
  removeDownload: (trackId: string) => void;
  playlists: Playlist[];
  createPlaylist: (name: string, initialTrackId?: string) => Playlist;
  deletePlaylist: (playlistId: string) => void;
  renamePlaylist: (playlistId: string, name: string) => void;
  toggleTrackInPlaylist: (playlistId: string, trackId: string) => void;

  // Modals / Toast
  playlistSheetTrackId: string | null;
  openPlaylistSheet: (trackId: string | null) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;

  // Search
  recentSearches: string[];
  addRecentSearch: (term: string) => void;
  clearRecentSearches: () => void;

  // Settings & Sleep timer
  appearance: AppearanceMode;
  setAppearance: (mode: AppearanceMode) => void;
  accentTheme: AccentThemeId;
  setAccentTheme: (id: AccentThemeId) => void;
  accentColors: [string, string];
  downloadQuality: AudioQuality;
  setDownloadQuality: (q: AudioQuality) => void;
  streamingQuality: AudioQuality;
  setStreamingQuality: (q: AudioQuality) => void;
  crossfadeSec: number;
  setCrossfadeSec: (s: number) => void;
  gapless: boolean;
  setGapless: (v: boolean) => void;
  normalizeVolume: boolean;
  setNormalizeVolume: (v: boolean) => void;
  autoplayRadio: boolean;
  setAutoplayRadio: (v: boolean) => void;
  eqPresetId: EQPresetId;
  eqGains: [number, number, number, number, number];
  setEqPreset: (id: EQPresetId) => void;
  setEqBand: (index: number, db: number) => void;
  sleepTimer: SleepTimerState;
  setSleepTimerMinutes: (minutes: number) => void;
  setSleepTimerEndOfTrack: () => void;
  extendSleepTimer: (minutes: number) => void;
  clearAllHistory: () => void;
  speedDialStyle: SpeedDialStyle;
  setSpeedDialStyle: (style: SpeedDialStyle) => void;
  playerStyle: PlayerStyle;
  setPlayerStyle: (style: PlayerStyle) => void;
}

const MusicContext = createContext<MusicContextValue | null>(null);

export const MusicProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = useMemo(() => loadPersisted(), []);

  const [activeTab, setActiveTabState] = useState<MainTab>('home');
  const [detailView, setDetailView] = useState<DetailView>(null);
  const [nowPlayingOpen, setNowPlayingOpen] = useState(false);

  const [queue, setQueue] = useState<string[]>(() => TRACKS.map((t) => t.id));
  const [queueIndex, setQueueIndex] = useState<number>(() => {
    const firstRecent = initial.recentlyPlayed[0];
    const idx = TRACKS.findIndex((t) => t.id === firstRecent);
    return idx >= 0 ? idx : 0;
  });

  const [isPlaying, setIsPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [playableDuration, setPlayableDuration] = useState(30);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>('off');
  const [volume, setVolumeState] = useState(initial.volume);

  const [recentlyPlayed, setRecentlyPlayed] = useState<string[]>(initial.recentlyPlayed);
  const [pinnedSpeedDialIds, setPinnedSpeedDialIds] = useState<string[]>(initial.pinnedSpeedDialIds);
  const [likedIds, setLikedIds] = useState<string[]>(initial.likedIds);
  const [followedArtistIds, setFollowedArtistIds] = useState<string[]>(initial.followedArtistIds);
  const [downloadedMap, setDownloadedMap] = useState<Record<string, AudioQuality>>(initial.downloadedMap);
  const [downloadingIds, setDownloadingIds] = useState<string[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>(initial.playlists);
  const [recentSearches, setRecentSearches] = useState<string[]>(initial.recentSearches);

  const [appearance, setAppearance] = useState<AppearanceMode>(initial.appearance);
  const [accentTheme, setAccentTheme] = useState<AccentThemeId>(initial.accentTheme);
  const [downloadQuality, setDownloadQuality] = useState<AudioQuality>(initial.downloadQuality);
  const [streamingQuality, setStreamingQuality] = useState<AudioQuality>(initial.streamingQuality);
  const [crossfadeSec, setCrossfadeSec] = useState<number>(initial.crossfadeSec);
  const [gapless, setGapless] = useState<boolean>(initial.gapless);
  const [normalizeVolume, setNormalizeVolume] = useState<boolean>(initial.normalizeVolume);
  const [autoplayRadio, setAutoplayRadio] = useState<boolean>(initial.autoplayRadio);
  const [eqPresetId, setEqPresetId] = useState<EQPresetId>(initial.eqPresetId);
  const [eqGains, setEqGains] = useState<[number, number, number, number, number]>(initial.eqGains);
  const [speedDialStyle, setSpeedDialStyle] = useState<SpeedDialStyle>(initial.speedDialStyle);
  const [playerStyle, setPlayerStyle] = useState<PlayerStyle>(initial.playerStyle);

  const [sleepTimer, setSleepTimer] = useState<SleepTimerState>({
    mode: 'off',
    durationMinutes: 0,
    remainingSeconds: 0,
  });

  const [playlistSheetTrackId, setPlaylistSheetTrackId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const currentTrackId = queue[queueIndex] ?? TRACKS[0].id;
  const currentTrack = useMemo(() => getTrackById(currentTrackId), [currentTrackId]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 2400);
  }, []);

  const setActiveTab = useCallback((tab: MainTab) => {
    setActiveTabState(tab);
    setDetailView(null);
  }, []);

  // Persist user preferences & library
  useEffect(() => {
    const payload: PersistedState = {
      recentlyPlayed,
      pinnedSpeedDialIds,
      likedIds,
      followedArtistIds,
      downloadedMap,
      playlists,
      recentSearches,
      appearance,
      accentTheme,
      downloadQuality,
      streamingQuality,
      crossfadeSec,
      gapless,
      normalizeVolume,
      autoplayRadio,
      eqPresetId,
      eqGains,
      volume,
      speedDialStyle,
      playerStyle,
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    recentlyPlayed,
    pinnedSpeedDialIds,
    likedIds,
    followedArtistIds,
    downloadedMap,
    playlists,
    recentSearches,
    appearance,
    accentTheme,
    downloadQuality,
    streamingQuality,
    crossfadeSec,
    gapless,
    normalizeVolume,
    autoplayRadio,
    eqPresetId,
    eqGains,
    volume,
    speedDialStyle,
    playerStyle,
  ]);

  // Apply Light / Dark / System class on <html>
  useEffect(() => {
    const root = document.documentElement;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');

    const apply = () => {
      const isDark = appearance === 'dark' || (appearance === 'system' && mq.matches);
      root.classList.toggle('dark', isDark);
    };

    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [appearance]);

  // Accent theme colors
  const accentColors = useMemo<[string, string]>(() => {
    const found = ACCENT_THEMES.find((t) => t.id === accentTheme);
    if (found?.colors) return found.colors;
    return currentTrack.colors;
  }, [accentTheme, currentTrack.colors]);

  useEffect(() => {
    const hexToRgb = (hex: string) => {
      const clean = hex.replace('#', '');
      const n = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
      return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
    };
    const root = document.documentElement.style;
    root.setProperty('--theme-1', accentColors[0]);
    root.setProperty('--theme-2', accentColors[1]);
    root.setProperty('--theme-rgb', hexToRgb(accentColors[0]));
    root.setProperty('--theme2-rgb', hexToRgb(accentColors[1]));
  }, [accentColors]);

  // Sync audio engine params
  useEffect(() => {
    audioEngine.setVolume(volume);
  }, [volume]);

  useEffect(() => {
    audioEngine.setEqualizer(eqGains);
  }, [eqGains]);

  useEffect(() => {
    audioEngine.setNormalize(normalizeVolume);
  }, [normalizeVolume]);

  // Record track in Recently Played / Speed Dial
  const recordRecentPlay = useCallback((trackId: string) => {
    setRecentlyPlayed((prev) => [trackId, ...prev.filter((id) => id !== trackId)].slice(0, 12));
  }, []);

  // Speed dial combines pinned tracks first, then recent plays, up to 9 items
  const speedDialTracks = useMemo(() => {
    const seen = new Set<string>();
    const ids: string[] = [];
    for (const id of pinnedSpeedDialIds) {
      if (!seen.has(id)) {
        seen.add(id);
        ids.push(id);
      }
    }
    for (const id of recentlyPlayed) {
      if (!seen.has(id)) {
        seen.add(id);
        ids.push(id);
      }
    }
    for (const t of TRACKS) {
      if (ids.length >= 9) break;
      if (!seen.has(t.id)) {
        seen.add(t.id);
        ids.push(t.id);
      }
    }
    return ids.slice(0, 9).map(getTrackById);
  }, [pinnedSpeedDialIds, recentlyPlayed]);

  const togglePinSpeedDial = useCallback(
    (trackId: string) => {
      setPinnedSpeedDialIds((prev) => {
        const exists = prev.includes(trackId);
        const next = exists ? prev.filter((id) => id !== trackId) : [trackId, ...prev];
        showToast(exists ? 'Unpinned from Speed Dial' : 'Pinned to Speed Dial');
        return next;
      });
    },
    [showToast]
  );

  // Advance track logic (used by both manual Next and natural track end)
  const advanceTrack = useCallback(
    (auto: boolean) => {
      if (auto && sleepTimer.mode === 'end_of_track') {
        audioEngine.pause();
        audioEngine.seek(0);
        setIsPlaying(false);
        setPosition(0);
        audioEngine.setFadeMultiplier(1);
        setSleepTimer({ mode: 'off', durationMinutes: 0, remainingSeconds: 0 });
        showToast('Sleep timer ended · Playback paused');
        return;
      }

      if (auto && repeat === 'one') {
        audioEngine.seek(0);
        void audioEngine.play(currentTrack);
        setPosition(0);
        return;
      }

      if (shuffle && queue.length > 1) {
        let nextIdx = Math.floor(Math.random() * queue.length);
        if (nextIdx === queueIndex) {
          nextIdx = (queueIndex + 1) % queue.length;
        }
        const nextId = queue[nextIdx];
        setQueueIndex(nextIdx);
        setPosition(0);
        void audioEngine.loadTrack(getTrackById(nextId), auto ? true : isPlaying);
        recordRecentPlay(nextId);
        return;
      }

      const nextIdx = queueIndex + 1;
      if (nextIdx < queue.length) {
        const nextId = queue[nextIdx];
        setQueueIndex(nextIdx);
        setPosition(0);
        void audioEngine.loadTrack(getTrackById(nextId), auto ? true : isPlaying);
        recordRecentPlay(nextId);
        return;
      }

      if (repeat === 'all') {
        const nextId = queue[0];
        setQueueIndex(0);
        setPosition(0);
        void audioEngine.loadTrack(getTrackById(nextId), auto ? true : isPlaying);
        recordRecentPlay(nextId);
        return;
      }

      if (auto && autoplayRadio) {
        const candidates = TRACKS.filter((t) => !queue.includes(t.id));
        const pool = candidates.length > 0 ? candidates : TRACKS.filter((t) => t.id !== currentTrackId);
        const pick =
          pool.find((t) => t.genre === currentTrack.genre) ??
          pool[Math.floor(Math.random() * pool.length)] ??
          TRACKS[0];
        setQueue((prev) => [...prev, pick.id]);
        setQueueIndex(queue.length);
        setPosition(0);
        void audioEngine.loadTrack(pick, true);
        recordRecentPlay(pick.id);
        return;
      }

      if (auto) {
        audioEngine.pause();
        audioEngine.seek(0);
        setIsPlaying(false);
        setQueueIndex(0);
        setPosition(0);
      } else {
        const nextId = queue[0];
        setQueueIndex(0);
        setPosition(0);
        void audioEngine.loadTrack(getTrackById(nextId), isPlaying);
        recordRecentPlay(nextId);
      }
    },
    [
      autoplayRadio,
      currentTrack,
      currentTrackId,
      isPlaying,
      queue,
      queueIndex,
      recordRecentPlay,
      repeat,
      showToast,
      shuffle,
      sleepTimer.mode,
    ]
  );

  const posRef = useRef<number>(0);
  posRef.current = position;
  const advanceRef = useRef(advanceTrack);
  advanceRef.current = advanceTrack;

  // Bind HTMLAudioElement callbacks once
  useEffect(() => {
    audioEngine.setCallbacks({
      onTimeUpdate: (time) => {
        setPosition(time);
      },
      onDurationChange: (dur) => {
        if (Number.isFinite(dur) && dur > 0) {
          setPlayableDuration(dur);
        }
      },
      onEnded: () => {
        advanceRef.current(true);
      },
      onError: (msg) => {
        showToast(msg);
      },
    });
  }, [showToast]);

  // Reset playableDuration when track changes
  useEffect(() => {
    setPlayableDuration(30);
  }, [currentTrack.id]);

  // Sync current track & playback state with audio engine
  useEffect(() => {
    void audioEngine.loadTrack(currentTrack, isPlaying);
  }, [currentTrack, isPlaying]);

  // Smooth high-frequency progress & crossfade envelope polling while playing
  useEffect(() => {
    if (!isPlaying) return;

    const interval = window.setInterval(() => {
      const time = audioEngine.getCurrentTime();
      const dur = audioEngine.getDuration() ?? playableDuration;
      setPosition(time);

      if (crossfadeSec > 0 && sleepTimer.mode !== 'minutes' && dur > 0) {
        const remaining = dur - time;
        const fadeWindow = Math.min(crossfadeSec, dur * 0.25);
        if (remaining < fadeWindow && remaining >= 0) {
          audioEngine.setFadeMultiplier(Math.max(0.15, remaining / fadeWindow));
        } else if (time < Math.min(1.2, fadeWindow)) {
          audioEngine.setFadeMultiplier(Math.min(1, 0.35 + time / Math.min(1.2, fadeWindow)));
        } else {
          audioEngine.setFadeMultiplier(1);
        }
      }
    }, 80);

    return () => window.clearInterval(interval);
  }, [isPlaying, playableDuration, crossfadeSec, sleepTimer.mode]);

  // Sleep Timer countdown effect (runs every 1s when mode === 'minutes')
  useEffect(() => {
    if (sleepTimer.mode !== 'minutes') return;

    const timer = window.setInterval(() => {
      setSleepTimer((prev) => {
        if (prev.mode !== 'minutes') return prev;
        const nextRem = prev.remainingSeconds - 1;

        if (nextRem <= 5 && nextRem > 0) {
          audioEngine.setFadeMultiplier(nextRem / 5);
        }

        if (nextRem <= 0) {
          audioEngine.pause();
          setIsPlaying(false);
          audioEngine.setFadeMultiplier(1);
          showToast('Sleep timer ended · Playback paused');
          return { mode: 'off', durationMinutes: 0, remainingSeconds: 0 };
        }
        return { ...prev, remainingSeconds: nextRem };
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [sleepTimer.mode, showToast]);

  const togglePlay = useCallback(() => {
    audioEngine.ensureContext();
    setIsPlaying((prev) => {
      const next = !prev;
      if (next) {
        audioEngine.setFadeMultiplier(1);
        void audioEngine.play(currentTrack);
        recordRecentPlay(currentTrackId);
      } else {
        audioEngine.pause();
      }
      return next;
    });
  }, [currentTrack, currentTrackId, recordRecentPlay]);

  const playTrack = useCallback(
    (trackId: string, newQueue?: string[]) => {
      audioEngine.ensureContext();
      audioEngine.setFadeMultiplier(1);
      const track = getTrackById(trackId);

      if (newQueue && newQueue.length > 0) {
        const idx = newQueue.indexOf(trackId);
        setQueue(newQueue);
        setQueueIndex(idx >= 0 ? idx : 0);
      } else {
        const existingIdx = queue.indexOf(trackId);
        if (existingIdx >= 0) {
          setQueueIndex(existingIdx);
        } else {
          const album = ALBUMS.find((a) => a.id === track.albumId);
          const base = album
            ? [
                ...album.trackIds,
                ...TRACKS.filter((t) => !album.trackIds.includes(t.id)).map((t) => t.id),
              ]
            : TRACKS.map((t) => t.id);
          setQueue(base);
          setQueueIndex(Math.max(0, base.indexOf(trackId)));
        }
      }

      setPosition(0);
      setIsPlaying(true);
      void audioEngine.loadTrack(track, true);
      recordRecentPlay(trackId);
    },
    [queue, recordRecentPlay]
  );

  const playCollection = useCallback(
    (trackIds: string[], startIndex = 0, shuffleStart = false) => {
      if (trackIds.length === 0) return;
      audioEngine.ensureContext();
      audioEngine.setFadeMultiplier(1);

      let list = [...trackIds];
      if (shuffleStart) {
        setShuffle(true);
        for (let i = list.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [list[i], list[j]] = [list[j], list[i]];
        }
        startIndex = 0;
      }
      const chosenId = list[startIndex];
      setQueue(list);
      setQueueIndex(startIndex);
      setPosition(0);
      setIsPlaying(true);
      void audioEngine.loadTrack(getTrackById(chosenId), true);
      recordRecentPlay(chosenId);
    },
    [recordRecentPlay]
  );

  const nextTrack = useCallback(() => {
    audioEngine.ensureContext();
    audioEngine.setFadeMultiplier(1);
    advanceTrack(false);
  }, [advanceTrack]);

  const prevTrack = useCallback(() => {
    audioEngine.ensureContext();
    audioEngine.setFadeMultiplier(1);
    if (posRef.current > 3) {
      audioEngine.seek(0);
      setPosition(0);
      return;
    }
    const prevIdx = queueIndex - 1 < 0 ? queue.length - 1 : queueIndex - 1;
    const prevId = queue[prevIdx];
    setQueueIndex(prevIdx);
    setPosition(0);
    void audioEngine.loadTrack(getTrackById(prevId), isPlaying);
    recordRecentPlay(prevId);
  }, [isPlaying, queue, queueIndex, recordRecentPlay]);

  const seekTo = useCallback(
    (seconds: number) => {
      const maxDur = audioEngine.getDuration() ?? playableDuration;
      const clamped = Math.max(0, Math.min(maxDur, seconds));
      audioEngine.seek(clamped);
      setPosition(clamped);
    },
    [playableDuration]
  );

  const toggleShuffle = useCallback(() => {
    setShuffle((prev) => {
      const next = !prev;
      showToast(next ? 'Shuffle enabled' : 'Shuffle off');
      return next;
    });
  }, [showToast]);

  const cycleRepeat = useCallback(() => {
    setRepeat((prev) => {
      const next: RepeatMode = prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off';
      showToast(
        next === 'off' ? 'Repeat off' : next === 'all' ? 'Repeating queue' : 'Repeating current track'
      );
      return next;
    });
  }, [showToast]);

  const setVolume = useCallback((val: number) => {
    setVolumeState(Math.max(0, Math.min(1, val)));
  }, []);

  const addToQueue = useCallback(
    (trackId: string) => {
      setQueue((prev) => [...prev, trackId]);
      showToast(`Added "${getTrackById(trackId).title}" to queue`);
    },
    [showToast]
  );

  const playNextInQueue = useCallback(
    (trackId: string) => {
      setQueue((prev) => {
        const copy = [...prev];
        copy.splice(queueIndex + 1, 0, trackId);
        return copy;
      });
      showToast(`"${getTrackById(trackId).title}" will play next`);
    },
    [queueIndex, showToast]
  );

  const removeFromQueue = useCallback((index: number) => {
    setQueue((prev) => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((_, i) => i !== index);
      setQueueIndex((qi) => {
        if (index < qi) return qi - 1;
        if (index === qi) return Math.min(qi, next.length - 1);
        return qi;
      });
      return next;
    });
  }, []);

  const jumpToQueueIndex = useCallback(
    (index: number) => {
      if (index < 0 || index >= queue.length) return;
      audioEngine.ensureContext();
      setQueueIndex(index);
      setPosition(0);
      setIsPlaying(true);
      void audioEngine.loadTrack(getTrackById(queue[index]), true);
      recordRecentPlay(queue[index]);
    },
    [queue, recordRecentPlay]
  );

  // Library actions
  const toggleLike = useCallback(
    (trackId: string) => {
      setLikedIds((prev) => {
        const exists = prev.includes(trackId);
        showToast(exists ? 'Removed from Liked Songs' : 'Saved to Liked Songs');
        return exists ? prev.filter((id) => id !== trackId) : [trackId, ...prev];
      });
    },
    [showToast]
  );

  const toggleFollowArtist = useCallback(
    (artistId: string) => {
      setFollowedArtistIds((prev) => {
        const exists = prev.includes(artistId);
        showToast(exists ? 'Unfollowed artist' : 'Following artist');
        return exists ? prev.filter((id) => id !== artistId) : [artistId, ...prev];
      });
    },
    [showToast]
  );

  const downloadTrack = useCallback(
    (trackId: string) => {
      if (downloadedMap[trackId]) {
        showToast('Already available offline');
        return;
      }
      if (downloadingIds.includes(trackId)) return;
      setDownloadingIds((prev) => [...prev, trackId]);
      const track = getTrackById(trackId);
      void audioEngine.cacheTrackAudio(track).then(() => {
        setDownloadingIds((prev) => prev.filter((id) => id !== trackId));
        setDownloadedMap((prev) => ({ ...prev, [trackId]: downloadQuality }));
        showToast(`Downloaded at ${downloadQuality} kbps`);
      });
    },
    [downloadQuality, downloadedMap, downloadingIds, showToast]
  );

  const removeDownload = useCallback(
    (trackId: string) => {
      void audioEngine.uncacheTrackAudio(getTrackById(trackId));
      setDownloadedMap((prev) => {
        const copy = { ...prev };
        delete copy[trackId];
        return copy;
      });
      showToast('Removed from offline downloads');
    },
    [showToast]
  );

  const createPlaylist = useCallback(
    (name: string, initialTrackId?: string) => {
      const paletteChoices: [string, string][] = [
        ['#3b6fb6', '#6b8cae'],
        ['#b4692e', '#574232'],
        ['#38507c', '#c98e4b'],
        ['#3c6268', '#7d9399'],
      ];
      const pl: Playlist = {
        id: 'pl-' + Date.now(),
        name: name.trim() || `Playlist ${playlists.length + 1}`,
        trackIds: initialTrackId ? [initialTrackId] : [],
        colors: paletteChoices[playlists.length % paletteChoices.length],
        createdAt: Date.now(),
      };
      setPlaylists((prev) => [pl, ...prev]);
      showToast(initialTrackId ? `Added to "${pl.name}"` : `Created "${pl.name}"`);
      return pl;
    },
    [playlists.length, showToast]
  );

  const deletePlaylist = useCallback(
    (playlistId: string) => {
      setPlaylists((prev) => prev.filter((p) => p.id !== playlistId));
      setDetailView((cur) => (cur?.type === 'playlist' && cur.id === playlistId ? null : cur));
      showToast('Playlist deleted');
    },
    [showToast]
  );

  const renamePlaylist = useCallback((playlistId: string, name: string) => {
    const clean = name.trim();
    if (!clean) return;
    setPlaylists((prev) => prev.map((p) => (p.id === playlistId ? { ...p, name: clean } : p)));
  }, []);

  const toggleTrackInPlaylist = useCallback(
    (playlistId: string, trackId: string) => {
      setPlaylists((prev) =>
        prev.map((p) => {
          if (p.id !== playlistId) return p;
          const exists = p.trackIds.includes(trackId);
          showToast(exists ? `Removed from "${p.name}"` : `Added to "${p.name}"`);
          return {
            ...p,
            trackIds: exists ? p.trackIds.filter((id) => id !== trackId) : [...p.trackIds, trackId],
          };
        })
      );
    },
    [showToast]
  );

  const addRecentSearch = useCallback((term: string) => {
    const clean = term.trim();
    if (!clean) return;
    setRecentSearches((prev) =>
      [clean, ...prev.filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(0, 6)
    );
  }, []);

  const clearRecentSearches = useCallback(() => setRecentSearches([]), []);

  const setEqPreset = useCallback((id: EQPresetId) => {
    setEqPresetId(id);
    const preset = EQ_PRESETS.find((p) => p.id === id);
    if (preset) {
      setEqGains([...preset.gains]);
    }
  }, []);

  const setEqBand = useCallback((index: number, db: number) => {
    setEqPresetId('custom');
    setEqGains((prev) => {
      const next = [...prev] as [number, number, number, number, number];
      next[index] = db;
      return next;
    });
  }, []);

  // Sleep Timer controls
  const setSleepTimerMinutes = useCallback(
    (minutes: number) => {
      audioEngine.setFadeMultiplier(1);
      if (minutes <= 0) {
        setSleepTimer({ mode: 'off', durationMinutes: 0, remainingSeconds: 0 });
        showToast('Sleep timer turned off');
        return;
      }
      setSleepTimer({
        mode: 'minutes',
        durationMinutes: minutes,
        remainingSeconds: minutes * 60,
      });
      showToast(`Sleep timer set for ${minutes} min`);
    },
    [showToast]
  );

  const setSleepTimerEndOfTrack = useCallback(() => {
    audioEngine.setFadeMultiplier(1);
    setSleepTimer({
      mode: 'end_of_track',
      durationMinutes: 0,
      remainingSeconds: Math.max(0, Math.floor(playableDuration - posRef.current)),
    });
    showToast('Sleep timer set for end of current track');
  }, [playableDuration, showToast]);

  const extendSleepTimer = useCallback(
    (minutes: number) => {
      setSleepTimer((prev) => {
        if (prev.mode !== 'minutes') return prev;
        return {
          ...prev,
          durationMinutes: prev.durationMinutes + minutes,
          remainingSeconds: prev.remainingSeconds + minutes * 60,
        };
      });
      audioEngine.setFadeMultiplier(1);
      showToast(`Added ${minutes} min to sleep timer`);
    },
    [showToast]
  );

  const clearAllHistory = useCallback(() => {
    setRecentlyPlayed(DEFAULT_SPEED_DIAL_IDS);
    setPinnedSpeedDialIds([]);
    setRecentSearches([]);
    showToast('Listening history reset');
  }, [showToast]);

  const openPlaylistSheet = useCallback((trackId: string | null) => {
    setPlaylistSheetTrackId(trackId);
  }, []);

  // Media Session API integration for hardware/lockscreen controls (mobile & APK!)
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: currentTrack.title,
      artist: currentTrack.artist,
      album: currentTrack.albumTitle,
      artwork: [{ src: currentTrack.cover, sizes: '600x600', type: 'image/jpeg' }],
    });
    navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
    navigator.mediaSession.setActionHandler('play', () => togglePlay());
    navigator.mediaSession.setActionHandler('pause', () => togglePlay());
    navigator.mediaSession.setActionHandler('previoustrack', () => prevTrack());
    navigator.mediaSession.setActionHandler('nexttrack', () => nextTrack());
  }, [currentTrack, isPlaying, nextTrack, prevTrack, togglePlay]);

  const value: MusicContextValue = {
    activeTab,
    setActiveTab,
    detailView,
    setDetailView,
    nowPlayingOpen,
    setNowPlayingOpen,
    currentTrack,
    isPlaying,
    position,
    playableDuration,
    queue,
    queueIndex,
    shuffle,
    repeat,
    volume,
    togglePlay,
    playTrack,
    playCollection,
    nextTrack,
    prevTrack,
    seekTo,
    toggleShuffle,
    cycleRepeat,
    setVolume,
    addToQueue,
    playNextInQueue,
    removeFromQueue,
    jumpToQueueIndex,
    recentlyPlayed,
    speedDialTracks,
    pinnedSpeedDialIds,
    togglePinSpeedDial,
    likedIds,
    toggleLike,
    followedArtistIds,
    toggleFollowArtist,
    downloadedMap,
    downloadingIds,
    downloadTrack,
    removeDownload,
    playlists,
    createPlaylist,
    deletePlaylist,
    renamePlaylist,
    toggleTrackInPlaylist,
    playlistSheetTrackId,
    openPlaylistSheet,
    toastMessage,
    showToast,
    recentSearches,
    addRecentSearch,
    clearRecentSearches,
    appearance,
    setAppearance,
    accentTheme,
    setAccentTheme,
    accentColors,
    downloadQuality,
    setDownloadQuality,
    streamingQuality,
    setStreamingQuality,
    crossfadeSec,
    setCrossfadeSec,
    gapless,
    setGapless,
    normalizeVolume,
    setNormalizeVolume,
    autoplayRadio,
    setAutoplayRadio,
    eqPresetId,
    eqGains,
    setEqPreset,
    setEqBand,
    sleepTimer,
    setSleepTimerMinutes,
    setSleepTimerEndOfTrack,
    extendSleepTimer,
    clearAllHistory,
    speedDialStyle,
    setSpeedDialStyle,
    playerStyle,
    setPlayerStyle,
  };

  return <MusicContext.Provider value={value}>{children}</MusicContext.Provider>;
};

export function useMusic(): MusicContextValue {
  const ctx = useContext(MusicContext);
  if (!ctx) throw new Error('useMusic must be used inside MusicProvider');
  return ctx;
}

export { CURATED_MIXES };
