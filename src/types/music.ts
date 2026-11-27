export type Genre = 'Pop' | 'Synthwave' | 'Alt-R&B' | 'Indie' | 'Dance' | 'UK Garage';

export type WaveformType = 'sine' | 'triangle';

export interface LyricLine {
  time: number; // seconds from start
  text: string;
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  artistId: string;
  albumId: string;
  albumTitle: string;
  trackNumber: number;
  genre: Genre;
  duration: number; // seconds
  cover: string;
  colors: [string, string];
  bpm: number;
  root: number;
  scale: number[];
  waveform: WaveformType;
  groove: 'ambient' | 'lofi' | 'acoustic' | 'jazz' | 'focus';
  plays: number;
  year: number;
  lyrics: LyricLine[];
  previewUrl?: string;
  itunesTrackId?: number;
  fallbackCover?: string;
}

export interface Album {
  id: string;
  title: string;
  artist: string;
  artistId: string;
  year: number;
  genre: Genre;
  cover: string;
  colors: [string, string];
  description: string;
  trackIds: string[];
}

export interface Artist {
  id: string;
  name: string;
  genre: Genre;
  monthlyListeners: string;
  cover: string;
  bio: string;
}

export interface CuratedMix {
  id: string;
  title: string;
  subtitle: string;
  cover: string;
  colors: [string, string];
  trackIds: string[];
}

export interface Playlist {
  id: string;
  name: string;
  description?: string;
  trackIds: string[];
  colors: [string, string];
  createdAt: number;
}

export type AppearanceMode = 'system' | 'light' | 'dark';

export type AccentThemeId = 'auto' | 'ocean' | 'sunset' | 'aurora' | 'lavender' | 'rose' | 'monochrome';

export interface AccentTheme {
  id: AccentThemeId;
  label: string;
  swatch: [string, string];
  colors?: [string, string];
}

export type AudioQuality = 96 | 160 | 320;

export type EQPresetId = 'flat' | 'warm' | 'bass' | 'vocal' | 'latenight' | 'custom';

export interface EQPreset {
  id: EQPresetId;
  label: string;
  gains: [number, number, number, number, number]; // dB for 60, 230, 910, 3600, 14000 Hz
}

export type SleepTimerMode = 'off' | 'minutes' | 'end_of_track';

export interface SleepTimerState {
  mode: SleepTimerMode;
  durationMinutes: number; // selected preset
  remainingSeconds: number;
}

export type SpeedDialStyle = 'wheel' | 'tiles';

export type PlayerStyle = 'default' | 'vinyl' | 'walkman';

