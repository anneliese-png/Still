import React from 'react';
import { Monitor, Moon, Plus, Sun, Trash2 } from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import { ACCENT_THEMES, EQ_PRESETS, formatTimePadded } from '../data/catalog';
import { AppearanceMode, AudioQuality } from '../types/music';

const SLEEP_PRESETS = [5, 10, 15, 30, 45, 60];
const QUALITIES: { value: AudioQuality; label: string; desc: string }[] = [
  { value: 96, label: '96 kbps', desc: 'Saver' },
  { value: 160, label: '160 kbps', desc: 'Standard' },
  { value: 320, label: '320 kbps', desc: 'Hi-Fi' },
];

export const SettingsView: React.FC = () => {
  const {
    sleepTimer,
    setSleepTimerMinutes,
    setSleepTimerEndOfTrack,
    extendSleepTimer,
    appearance,
    setAppearance,
    accentTheme,
    setAccentTheme,
    streamingQuality,
    setStreamingQuality,
    downloadQuality,
    setDownloadQuality,
    crossfadeSec,
    setCrossfadeSec,
    gapless,
    setGapless,
    normalizeVolume,
    setNormalizeVolume,
    autoplayRadio,
    setAutoplayRadio,
    eqPresetId,
    setEqPreset,
    downloadedMap,
    clearAllHistory,
    speedDialStyle,
    setSpeedDialStyle,
    playerStyle,
    setPlayerStyle,
  } = useMusic();

  const totalSec = sleepTimer.durationMinutes * 60;
  const sleepProgress =
    sleepTimer.mode === 'minutes' && totalSec > 0
      ? Math.max(0, Math.min(100, (sleepTimer.remainingSeconds / totalSec) * 100))
      : 0;

  return (
    <div className="flex flex-col gap-5 px-4 py-4 pb-10">
      <h1 className="text-2xl font-bold tracking-tight">Settings</h1>

      {/* SLEEP TIMER — Inside Settings Tab */}
      <section
        aria-labelledby="sleep-timer-heading"
        className="emboss rounded-3xl p-4 flex flex-col gap-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Moon className="w-4 h-4" style={{ color: 'var(--theme-1)' }} />
              <h2 id="sleep-timer-heading" className="text-sm font-bold">
                Sleep timer
              </h2>
            </div>
            <p className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 mt-1">
              Smoothly fades audio out and pauses playback when time expires.
            </p>
          </div>
          {sleepTimer.mode !== 'off' && (
            <button
              type="button"
              onClick={() => setSleepTimerMinutes(0)}
              className="emboss-sm px-3 py-1.5 rounded-full text-[11px] font-bold text-neutral-700 dark:text-neutral-200 shrink-0"
            >
              Turn off
            </button>
          )}
        </div>

        {sleepTimer.mode !== 'off' && (
          <div className="emboss-inset rounded-2xl p-3.5 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                  {sleepTimer.mode === 'end_of_track'
                    ? 'Pausing after current track'
                    : 'Playback pauses in'}
                </div>
                <div
                  className="text-xl font-extrabold tabular-nums mt-0.5"
                  style={{ color: 'var(--theme-1)' }}
                >
                  {sleepTimer.mode === 'end_of_track'
                    ? 'End of track'
                    : formatTimePadded(sleepTimer.remainingSeconds)}
                </div>
              </div>
              {sleepTimer.mode === 'minutes' && (
                <button
                  type="button"
                  onClick={() => extendSleepTimer(5)}
                  className="theme-gradient theme-glow h-8 px-3 rounded-full text-white text-[11px] font-bold flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" />
                  <span>5 min</span>
                </button>
              )}
            </div>

            {sleepTimer.mode === 'minutes' && (
              <div className="h-1.5 w-full rounded-full bg-neutral-300/60 dark:bg-white/10 overflow-hidden">
                <div
                  className="theme-gradient h-full rounded-full transition-all duration-500"
                  style={{ width: `${sleepProgress}%` }}
                />
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => setSleepTimerMinutes(0)}
            className={`h-9 rounded-2xl text-[11px] font-bold transition-all ${
              sleepTimer.mode === 'off'
                ? 'theme-gradient text-white theme-glow'
                : 'emboss-sm text-neutral-600 dark:text-neutral-300'
            }`}
          >
            Off
          </button>

          {SLEEP_PRESETS.map((mins) => {
            const active = sleepTimer.mode === 'minutes' && sleepTimer.durationMinutes === mins;
            return (
              <button
                key={mins}
                type="button"
                onClick={() => setSleepTimerMinutes(mins)}
                className={`h-9 rounded-2xl text-[11px] font-bold tabular-nums transition-all ${
                  active
                    ? 'theme-gradient text-white theme-glow'
                    : 'emboss-sm text-neutral-600 dark:text-neutral-300'
                }`}
              >
                {mins}m
              </button>
            );
          })}

          <button
            type="button"
            onClick={setSleepTimerEndOfTrack}
            className={`h-9 rounded-2xl text-[11px] font-bold transition-all ${
              sleepTimer.mode === 'end_of_track'
                ? 'theme-gradient text-white theme-glow'
                : 'emboss-sm text-neutral-600 dark:text-neutral-300'
            }`}
          >
            Track
          </button>
        </div>
      </section>

      {/* Appearance & Themes (Enhanced visual presence) */}
      <section className="emboss rounded-3xl p-4 flex flex-col gap-4">
        <h2 className="text-sm font-bold">Appearance & Theme</h2>

        <div className="emboss-inset grid grid-cols-3 gap-1.5 p-1.5 rounded-full">
          {(
            [
              { id: 'system', label: 'System', Icon: Monitor },
              { id: 'light', label: 'Light', Icon: Sun },
              { id: 'dark', label: 'Dark', Icon: Moon },
            ] as { id: AppearanceMode; label: string; Icon: React.FC<{ className?: string }> }[]
          ).map(({ id, label, Icon }) => {
            const active = appearance === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setAppearance(id)}
                className={`py-2 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                  active
                    ? 'emboss-sm text-neutral-950 dark:text-white'
                    : 'text-neutral-500 dark:text-neutral-400'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <div>
          <div className="text-xs font-bold mb-1">Color theme</div>
          <div className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 mb-3">
            Tints ambient background washes, controls, and progress arcs
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {ACCENT_THEMES.map((theme) => {
              const active = accentTheme === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => setAccentTheme(theme.id)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-2xl text-xs font-bold transition-all ${
                    active ? 'emboss-inset' : 'emboss-sm'
                  }`}
                >
                  <span
                    className="w-6 h-6 rounded-full shrink-0 shadow-sm ring-2 ring-white/80 dark:ring-white/15"
                    style={{
                      background: `linear-gradient(135deg, ${theme.swatch[0]}, ${theme.swatch[1]})`,
                    }}
                  />
                  <span className="truncate">{theme.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Speed Dial Style */}
        <div className="pt-3 border-t border-neutral-200/60 dark:border-white/[0.06]">
          <div className="text-xs font-bold mb-1">Speed dial layout</div>
          <div className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 mb-2.5">
            Choose how recently played tracks appear on Home
          </div>
          <div className="emboss-inset grid grid-cols-2 gap-1.5 p-1.5 rounded-full">
            {(
              [
                { id: 'wheel', label: 'Wheel' },
                { id: 'tiles', label: 'Tiles (3×3)' },
              ] as const
            ).map((opt) => {
              const active = speedDialStyle === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSpeedDialStyle(opt.id)}
                  className={`py-2 rounded-full text-xs font-bold transition-all ${
                    active
                      ? 'emboss-sm text-neutral-950 dark:text-white'
                      : 'text-neutral-500 dark:text-neutral-400'
                  }`}
                  style={active ? { color: 'var(--theme-1)' } : undefined}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Player Interface Style */}
        <div className="pt-3 border-t border-neutral-200/60 dark:border-white/[0.06]">
          <div className="text-xs font-bold mb-1">Player interface</div>
          <div className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 mb-2.5">
            Switch the Now Playing visual deck
          </div>
          <div className="emboss-inset grid grid-cols-3 gap-1.5 p-1.5 rounded-full">
            {(
              [
                { id: 'default', label: 'Default' },
                { id: 'vinyl', label: 'Vinyl' },
                { id: 'walkman', label: 'Walkman CD' },
              ] as const
            ).map((opt) => {
              const active = playerStyle === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPlayerStyle(opt.id)}
                  className={`py-2 rounded-full text-[11px] font-bold transition-all ${
                    active
                      ? 'emboss-sm text-neutral-950 dark:text-white'
                      : 'text-neutral-500 dark:text-neutral-400'
                  }`}
                  style={active ? { color: 'var(--theme-1)' } : undefined}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Audio & Streaming Quality */}
      <section className="emboss rounded-3xl p-4 flex flex-col gap-4">
        <h2 className="text-sm font-bold">Audio & Playback</h2>

        <div className="flex flex-col gap-2">
          <div className="text-xs font-bold">Streaming quality</div>
          <div className="grid grid-cols-3 gap-2">
            {QUALITIES.map((q) => (
              <button
                key={q.value}
                type="button"
                onClick={() => setStreamingQuality(q.value)}
                className={`p-2.5 rounded-2xl text-left transition-all ${
                  streamingQuality === q.value ? 'emboss-inset' : 'emboss-sm'
                }`}
              >
                <div
                  className="text-xs font-bold tabular-nums"
                  style={streamingQuality === q.value ? { color: 'var(--theme-1)' } : undefined}
                >
                  {q.label}
                </div>
                <div className="text-[10px] font-medium text-neutral-500 dark:text-neutral-400">
                  {q.desc}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2 pt-2 border-t border-neutral-200/60 dark:border-white/[0.06]">
          <div className="text-xs font-bold">Download quality</div>
          <div className="grid grid-cols-3 gap-2">
            {QUALITIES.map((q) => (
              <button
                key={q.value}
                type="button"
                onClick={() => setDownloadQuality(q.value)}
                className={`p-2.5 rounded-2xl text-left transition-all ${
                  downloadQuality === q.value ? 'emboss-inset' : 'emboss-sm'
                }`}
              >
                <div
                  className="text-xs font-bold tabular-nums"
                  style={downloadQuality === q.value ? { color: 'var(--theme-1)' } : undefined}
                >
                  {q.label}
                </div>
                <div className="text-[10px] font-medium text-neutral-500 dark:text-neutral-400">
                  {q.desc}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2 pt-2 border-t border-neutral-200/60 dark:border-white/[0.06]">
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold">Equalizer preset</div>
            <span className="text-[11px] font-semibold text-neutral-500">
              {eqPresetId === 'custom'
                ? 'Custom'
                : EQ_PRESETS.find((p) => p.id === eqPresetId)?.label}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {EQ_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setEqPreset(p.id)}
                className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-all ${
                  eqPresetId === p.id
                    ? 'theme-gradient text-white theme-glow'
                    : 'emboss-sm text-neutral-600 dark:text-neutral-300'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2 pt-2 border-t border-neutral-200/60 dark:border-white/[0.06]">
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold">Crossfade</div>
            <span className="text-xs font-bold tabular-nums" style={{ color: 'var(--theme-1)' }}>
              {crossfadeSec}s
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={12}
            step={1}
            value={crossfadeSec}
            aria-label="Crossfade seconds"
            onChange={(e) => setCrossfadeSec(Number(e.target.value))}
            className="w-full cursor-pointer"
            style={{ accentColor: 'var(--theme-1)' }}
          />
        </div>

        <div className="flex flex-col divide-y divide-neutral-200/60 dark:divide-white/[0.06] pt-1 border-t border-neutral-200/60 dark:border-white/[0.06]">
          <label className="flex items-center justify-between py-3 cursor-pointer">
            <div>
              <div className="text-xs font-bold">Gapless playback</div>
              <div className="text-[11px] font-medium text-neutral-500">
                Seamless album track transitions
              </div>
            </div>
            <input
              type="checkbox"
              checked={gapless}
              onChange={(e) => setGapless(e.target.checked)}
              className="w-4 h-4"
              style={{ accentColor: 'var(--theme-1)' }}
            />
          </label>

          <label className="flex items-center justify-between py-3 cursor-pointer">
            <div>
              <div className="text-xs font-bold">Normalize volume</div>
              <div className="text-[11px] font-medium text-neutral-500">
                Consistent loudness across tracks
              </div>
            </div>
            <input
              type="checkbox"
              checked={normalizeVolume}
              onChange={(e) => setNormalizeVolume(e.target.checked)}
              className="w-4 h-4"
              style={{ accentColor: 'var(--theme-1)' }}
            />
          </label>

          <label className="flex items-center justify-between pt-3 cursor-pointer">
            <div>
              <div className="text-xs font-bold">Autoplay radio</div>
              <div className="text-[11px] font-medium text-neutral-500">
                Continue with similar moods after queue ends
              </div>
            </div>
            <input
              type="checkbox"
              checked={autoplayRadio}
              onChange={(e) => setAutoplayRadio(e.target.checked)}
              className="w-4 h-4"
              style={{ accentColor: 'var(--theme-1)' }}
            />
          </label>
        </div>
      </section>

      {/* Storage & History */}
      <section className="emboss rounded-3xl p-4 flex items-center justify-between gap-3">
        <div>
          <div className="text-xs font-bold">Offline & Speed Dial data</div>
          <div className="text-[11px] font-medium text-neutral-500 mt-0.5 tabular-nums">
            {Object.keys(downloadedMap).length} tracks cached offline
          </div>
        </div>
        <button
          type="button"
          onClick={clearAllHistory}
          className="emboss-sm h-9 px-3.5 rounded-full text-[11px] font-bold text-rose-500 flex items-center gap-1.5 shrink-0"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>
      </section>
    </div>
  );
};
