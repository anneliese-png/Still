import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  ChevronDown,
  Download,
  Heart,
  ListMusic,
  Mic2,
  Moon,
  Pause,
  Play,
  Plus,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Sliders,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { audioEngine } from '../audio/engine';
import { useMusic } from '../context/MusicContext';
import { EQ_PRESETS, formatDuration, formatTimePadded, getTrackById } from '../data/catalog';
import { ArcScrubber } from './ArcScrubber';
import { CoverImage } from './CoverImage';

type SubPanel = 'player' | 'lyrics' | 'queue' | 'eq';

interface NowPlayingViewProps {
  onClose?: () => void;
}

const EQ_BAND_LABELS = ['60Hz', '230Hz', '910Hz', '3.6k', '14k'];

export const NowPlayingView: React.FC<NowPlayingViewProps> = ({ onClose }) => {
  const {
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
    nextTrack,
    prevTrack,
    seekTo,
    toggleShuffle,
    cycleRepeat,
    setVolume,
    removeFromQueue,
    jumpToQueueIndex,
    likedIds,
    toggleLike,
    downloadedMap,
    downloadingIds,
    downloadTrack,
    openPlaylistSheet,
    setDetailView,
    setNowPlayingOpen,
    setActiveTab,
    autoplayRadio,
    setAutoplayRadio,
    eqPresetId,
    eqGains,
    setEqPreset,
    setEqBand,
    sleepTimer,
    streamingQuality,
    playerStyle,
  } = useMusic();

  const [panel, setPanel] = useState<SubPanel>('player');
  const prevPanelRef = useRef<SubPanel>('player');
  const panelOrder: SubPanel[] = ['player', 'lyrics', 'queue', 'eq'];
  const panelDir =
    panelOrder.indexOf(panel) >= panelOrder.indexOf(prevPanelRef.current) ? 1 : -1;

  useEffect(() => {
    prevPanelRef.current = panel;
  }, [panel]);

  const [spectrum, setSpectrum] = useState<number[]>([0.18, 0.3, 0.45, 0.28, 0.4, 0.2]);

  useEffect(() => {
    if (!isPlaying) return;
    const buf = new Uint8Array(32);
    const id = window.setInterval(() => {
      audioEngine.getSpectrumData(buf);
      const bars = [2, 4, 6, 9, 12, 16].map((idx) => {
        const val = buf[idx] ?? 0;
        return Math.max(0.14, Math.min(1, val / 180));
      });
      setSpectrum(bars);
    }, 90);
    return () => window.clearInterval(id);
  }, [isPlaying]);

  const isLiked = likedIds.includes(currentTrack.id);
  const isDownloaded = Boolean(downloadedMap[currentTrack.id]);
  const isDownloading = downloadingIds.includes(currentTrack.id);

  const activeLyricIdx = currentTrack.lyrics.reduce((acc, line, idx) => {
    return position >= line.time ? idx : acc;
  }, 0);

  const openAlbum = () => {
    setDetailView({ type: 'album', id: currentTrack.albumId });
    setNowPlayingOpen(false);
  };

  const openSleepTimerInSettings = () => {
    setActiveTab('settings');
    setNowPlayingOpen(false);
  };

  return (
    <div className="relative flex flex-col h-full bg-[var(--surface)] text-neutral-900 dark:text-neutral-100 select-none overflow-hidden">
      {/* Soft Theme-Tinted Ambient Wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full blur-3xl opacity-30 dark:opacity-25 transition-colors duration-700"
        style={{ background: 'var(--theme-1)' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-24 w-72 h-72 rounded-full blur-3xl opacity-25 dark:opacity-20 transition-colors duration-700"
        style={{ background: 'var(--theme-2)' }}
      />

      {/* Top Bar */}
      <div className="relative z-10 flex items-center justify-between px-3 pt-safe h-14 shrink-0">
        <button
          type="button"
          onClick={onClose}
          aria-label="Minimize player"
          className="emboss-sm w-10 h-10 flex items-center justify-center rounded-full active:scale-95 transition-transform"
        >
          <ChevronDown className="w-5 h-5" />
        </button>

        {/* Embossed Mode Switcher */}
        <div className="emboss-inset flex items-center gap-1 p-1 rounded-full">
          {(
            [
              { id: 'player', label: 'Player', Icon: null },
              { id: 'lyrics', label: 'Lyrics', Icon: Mic2 },
              { id: 'queue', label: 'Queue', Icon: ListMusic },
              { id: 'eq', label: 'EQ', Icon: Sliders },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = panel === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setPanel(id)}
                className={`relative px-2.5 py-1.5 rounded-full text-[11px] font-bold transition-colors flex items-center gap-1 whitespace-nowrap ${
                  active
                    ? 'text-neutral-950 dark:text-white'
                    : 'text-neutral-500 dark:text-neutral-400'
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="now-playing-mode-pill"
                    transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                    className="emboss-sm absolute inset-0 rounded-full -z-0"
                  />
                )}
                {Icon && <Icon className="relative z-10 w-3 h-3" />}
                <span className="relative z-10">{label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={openSleepTimerInSettings}
          title="Sleep timer in Settings"
          aria-label="Sleep timer settings"
          className={`emboss-sm w-10 h-10 flex items-center justify-center rounded-full transition-colors ${
            sleepTimer.mode !== 'off'
              ? 'text-amber-500'
              : 'text-neutral-500 dark:text-neutral-400'
          }`}
        >
          <Moon className="w-4 h-4" />
        </button>
      </div>

      <div className="relative z-10 flex-1 min-h-0 overflow-hidden">
        <AnimatePresence initial={false} custom={panelDir} mode="sync">
          {/* Main Player Tab */}
          {panel === 'player' && (
            <motion.div
              key="sub-player"
              custom={panelDir}
              initial={{ x: panelDir * 36, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: panelDir * -36, opacity: 0 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0 flex flex-col items-center justify-between px-5 pb-5 overflow-y-auto no-scrollbar will-change-transform"
            >
          {/* Style 1: Default Arched Capsule + Curved Arc Scrubber */}
          {playerStyle === 'default' && (
            <div className="w-full flex flex-col items-center">
              <div className="relative w-full max-w-[258px] flex flex-col items-center">
                <div
                  onClick={openAlbum}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') openAlbum();
                  }}
                  title={`View album: ${currentTrack.albumTitle}`}
                  className="emboss p-1.5 rounded-b-[999px] rounded-t-2xl cursor-pointer group"
                >
                  <div className="relative w-[212px] h-[278px] rounded-b-[999px] rounded-t-xl overflow-hidden bg-neutral-900">
                    <CoverImage
                      src={currentTrack.cover}
                      fallbackSrc={currentTrack.fallbackCover}
                      alt={`${currentTrack.title} artwork`}
                      colors={currentTrack.colors}
                      className="w-full h-full transition-transform duration-700 group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />

                    <div className="absolute inset-x-4 bottom-8 text-center">
                      <h2 className="text-lg font-bold text-white leading-tight truncate">
                        {currentTrack.title}
                      </h2>
                      <p className="mt-1 text-xs font-medium text-white/75 truncate">
                        {currentTrack.artist}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Semicircular Arc Scrubber hugging bottom of capsule */}
                <div className="-mt-[94px] w-full flex flex-col items-center z-10">
                  <ArcScrubber
                    position={position}
                    duration={playableDuration}
                    onSeek={seekTo}
                  />
                </div>
              </div>

              {/* Timestamps & Live Spectrum */}
              <div className="-mt-1 flex flex-col items-center gap-1.5">
                <div className="flex items-center gap-2 text-xs font-bold tabular-nums text-neutral-700 dark:text-neutral-200">
                  <span>{formatTimePadded(position)}</span>
                  <span className="text-neutral-400" aria-hidden="true">
                    /
                  </span>
                  <span className="text-neutral-400">{formatTimePadded(playableDuration)}</span>
                </div>
              </div>
            </div>
          )}

          {/* Style 2: Vinyl Player with Artwork Label, Grooved Disc, Tonearm & Embossed Scrubber */}
          {playerStyle === 'vinyl' && (
            <div className="w-full flex flex-col items-center gap-3.5 pt-1">
              <div className="emboss relative w-[264px] h-[264px] rounded-[34px] p-4 flex items-center justify-center">
                {/* Platter recess */}
                <div className="emboss-inset w-full h-full rounded-full p-2 flex items-center justify-center relative">
                  {/* Spinning Vinyl Disc */}
                  <div
                    onClick={openAlbum}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') openAlbum();
                    }}
                    title={`View album: ${currentTrack.albumTitle}`}
                    className="relative w-full h-full rounded-full cursor-pointer shadow-xl animate-spin-disc"
                    style={{
                      animationPlayState: isPlaying ? 'running' : 'paused',
                      background:
                        'repeating-radial-gradient(circle, #0e0f13 0px, #0e0f13 2px, #1d1f26 3px, #121318 4px)',
                    }}
                  >
                    {/* Subtle vinyl specular sheen */}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full pointer-events-none opacity-35"
                      style={{
                        background:
                          'conic-gradient(from 30deg, transparent 0 10%, rgba(255,255,255,0.4) 18%, transparent 28% 55%, rgba(255,255,255,0.28) 64%, transparent 74%)',
                      }}
                    />

                    {/* Large Center Artwork Label */}
                    <div className="absolute inset-[18%] rounded-full overflow-hidden ring-2 ring-black/60 shadow-inner">
                      <CoverImage
                        src={currentTrack.cover}
                        fallbackSrc={currentTrack.fallbackCover}
                        alt={`${currentTrack.title} artwork`}
                        colors={currentTrack.colors}
                        className="w-full h-full"
                      />
                      {/* Center Spindle Hole */}
                      <div className="absolute inset-[42%] rounded-full bg-[#eef1f7] dark:bg-[#14161e] ring-2 ring-black/40 shadow-inner" />
                    </div>
                  </div>
                </div>

                {/* Turntable Tonearm */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-3.5 right-3.5 w-8 h-36 origin-[16px_16px] transition-transform duration-700 ease-out"
                  style={{ transform: isPlaying ? 'rotate(22deg)' : 'rotate(-6deg)' }}
                >
                  <div className="w-8 h-8 rounded-full emboss-sm flex items-center justify-center">
                    <div className="w-3 h-3 rounded-full bg-neutral-400 dark:bg-neutral-500" />
                  </div>
                  <div className="mx-auto w-1.5 h-24 rounded-full bg-gradient-to-b from-neutral-300 via-neutral-100 to-neutral-400 dark:from-neutral-600 dark:via-neutral-400 dark:to-neutral-700 shadow" />
                  <div className="mx-auto w-3.5 h-6 -mt-1 rounded-sm bg-neutral-800 dark:bg-neutral-200 shadow-md" />
                </div>
              </div>

              {/* Track Title & Artist */}
              <button type="button" onClick={openAlbum} className="text-center max-w-[280px]">
                <h2 className="text-lg font-bold truncate">{currentTrack.title}</h2>
                <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                  {currentTrack.artist} · {currentTrack.albumTitle}
                </p>
              </button>

              {/* Linear Embossed Scrubber */}
              <div className="w-full max-w-[300px] flex flex-col gap-1.5">
                <input
                  type="range"
                  min={0}
                  max={playableDuration}
                  step={1}
                  value={Math.min(playableDuration, Math.floor(position))}
                  aria-label="Seek track position"
                  onChange={(e) => seekTo(Number(e.target.value))}
                  className="w-full h-1.5 cursor-pointer"
                  style={{ accentColor: 'var(--theme-1)' }}
                />
                <div className="flex items-center justify-between text-[11px] font-bold tabular-nums text-neutral-500 dark:text-neutral-400">
                  <span>{formatTimePadded(position)}</span>
                  <span>{formatTimePadded(playableDuration)}</span>
                </div>
              </div>
            </div>
          )}

          {/* Style 3: Walkman CD Player with Spinning Artwork Disc Window & LCD Readout */}
          {playerStyle === 'walkman' && (
            <div className="w-full flex flex-col items-center gap-3.5 pt-1">
              <div className="emboss w-full max-w-[274px] rounded-[40px] p-4 flex flex-col items-center gap-3.5">
                {/* Circular Walkman CD Lid Window */}
                <div className="emboss-inset w-[212px] h-[212px] rounded-full p-2.5 flex items-center justify-center relative">
                  <div
                    onClick={openAlbum}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') openAlbum();
                    }}
                    title={`View album: ${currentTrack.albumTitle}`}
                    className="relative w-full h-full rounded-full overflow-hidden cursor-pointer shadow-lg animate-spin-disc ring-2 ring-white/50 dark:ring-white/15"
                    style={{ animationPlayState: isPlaying ? 'running' : 'paused' }}
                  >
                    <CoverImage
                      src={currentTrack.cover}
                      fallbackSrc={currentTrack.fallbackCover}
                      alt={`${currentTrack.title} artwork`}
                      colors={currentTrack.colors}
                      className="w-full h-full"
                    />
                    {/* Iridescent Compact Disc Sheen */}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full pointer-events-none opacity-45 mix-blend-screen"
                      style={{
                        background:
                          'conic-gradient(from 45deg, transparent 0 12%, rgba(255,255,255,0.6) 20%, rgba(var(--theme-rgb),0.45) 28%, transparent 38% 60%, rgba(255,255,255,0.5) 70%, transparent 82%)',
                      }}
                    />
                    {/* Polycarbonate Inner CD Clamping Ring & Spindle */}
                    <div className="absolute inset-[35%] rounded-full border-2 border-white/60 bg-white/25 backdrop-blur-[2px]" />
                    <div className="absolute inset-[43%] rounded-full bg-[#eef1f7] dark:bg-[#14161e] ring-2 ring-white/70 dark:ring-white/25 shadow-inner" />
                  </div>
                </div>

                {/* Walkman Embossed Track Readout Strip */}
                <button
                  type="button"
                  onClick={openAlbum}
                  className="emboss-inset w-full rounded-2xl px-3.5 py-2.5 text-left flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div
                      className="text-[10px] font-bold tracking-wider uppercase tabular-nums"
                      style={{ color: 'var(--theme-1)' }}
                    >
                      CD · {String(currentTrack.trackNumber).padStart(2, '0')} · {currentTrack.genre}
                    </div>
                    <div className="text-sm font-bold truncate mt-0.5">{currentTrack.title}</div>
                    <div className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 truncate">
                      {currentTrack.artist}
                    </div>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <div className="text-xs font-extrabold">{formatTimePadded(position)}</div>
                    <div className="text-[10px] font-semibold text-neutral-400">
                      {formatTimePadded(playableDuration)}
                    </div>
                  </div>
                </button>
              </div>

              {/* Linear Embossed Scrubber */}
              <div className="w-full max-w-[274px]">
                <input
                  type="range"
                  min={0}
                  max={playableDuration}
                  step={1}
                  value={Math.min(playableDuration, Math.floor(position))}
                  aria-label="Seek track position"
                  onChange={(e) => seekTo(Number(e.target.value))}
                  className="w-full h-1.5 cursor-pointer"
                  style={{ accentColor: 'var(--theme-1)' }}
                />
              </div>
            </div>
          )}

          {/* Live subtle spectrum bars */}
          <div className="flex items-end gap-1 h-3 -mt-1" aria-hidden="true">
            {spectrum.map((val, i) => (
              <span
                key={i}
                className="w-[2.5px] rounded-full transition-all duration-100"
                style={{
                  height: `${isPlaying ? Math.round(val * 12) : 2}px`,
                  background: 'var(--theme-1)',
                }}
              />
            ))}
          </div>

          {/* Minimal Embossed Transport Dock */}
          <div className="w-full max-w-[332px] flex flex-col gap-4 mt-2">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={toggleShuffle}
                aria-label={shuffle ? 'Shuffle on' : 'Shuffle off'}
                className={`w-11 h-11 flex items-center justify-center rounded-full transition-all ${
                  shuffle ? 'emboss-inset' : 'emboss-sm text-neutral-500 dark:text-neutral-400'
                }`}
                style={shuffle ? { color: 'var(--theme-1)' } : undefined}
              >
                <Shuffle className="w-4 h-4" />
              </button>

              {/* Center Embossed Pill Dock */}
              <div className="emboss-pill flex items-center gap-3 px-4 py-1.5 rounded-full">
                <button
                  type="button"
                  onClick={prevTrack}
                  aria-label="Previous track"
                  className="w-11 h-11 flex items-center justify-center rounded-full text-neutral-800 dark:text-neutral-200 active:scale-90 transition-transform"
                >
                  <SkipBack className="w-5 h-5 fill-current" />
                </button>

                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  className="theme-gradient theme-glow w-14 h-14 -my-2 rounded-full text-white flex items-center justify-center active:scale-95 transition-transform"
                >
                  {isPlaying ? (
                    <Pause className="w-6 h-6 fill-current" />
                  ) : (
                    <Play className="w-6 h-6 fill-current ml-0.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={nextTrack}
                  aria-label="Next track"
                  className="w-11 h-11 flex items-center justify-center rounded-full text-neutral-800 dark:text-neutral-200 active:scale-90 transition-transform"
                >
                  <SkipForward className="w-5 h-5 fill-current" />
                </button>
              </div>

              <button
                type="button"
                onClick={cycleRepeat}
                aria-label={`Repeat: ${repeat}`}
                className={`w-11 h-11 flex items-center justify-center rounded-full transition-all ${
                  repeat !== 'off'
                    ? 'emboss-inset'
                    : 'emboss-sm text-neutral-500 dark:text-neutral-400'
                }`}
                style={repeat !== 'off' ? { color: 'var(--theme-1)' } : undefined}
              >
                {repeat === 'one' ? <Repeat1 className="w-4 h-4" /> : <Repeat className="w-4 h-4" />}
              </button>
            </div>

            {/* Embossed Secondary Action Bar & Volume */}
            <div className="emboss-sm rounded-2xl px-3 py-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => toggleLike(currentTrack.id)}
                  aria-label={isLiked ? 'Unlike' : 'Like'}
                  className={`w-9 h-9 flex items-center justify-center rounded-full ${
                    isLiked ? 'text-rose-500' : 'text-neutral-500 dark:text-neutral-400'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
                </button>

                <button
                  type="button"
                  onClick={() => downloadTrack(currentTrack.id)}
                  aria-label={isDownloaded ? 'Downloaded' : 'Download'}
                  className={`w-9 h-9 flex items-center justify-center rounded-full ${
                    isDownloaded
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : isDownloading
                      ? 'text-neutral-500 animate-pulse'
                      : 'text-neutral-500 dark:text-neutral-400'
                  }`}
                >
                  {isDownloaded ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
                </button>

                <button
                  type="button"
                  onClick={() => openPlaylistSheet(currentTrack.id)}
                  aria-label="Add to playlist"
                  className="w-9 h-9 flex items-center justify-center rounded-full text-neutral-500 dark:text-neutral-400"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-2 flex-1 max-w-[140px]">
                <button
                  type="button"
                  onClick={() => setVolume(volume > 0 ? 0 : 0.72)}
                  aria-label={volume === 0 ? 'Unmute' : 'Mute'}
                  className="text-neutral-500 dark:text-neutral-400"
                >
                  {volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={volume}
                  aria-label="Volume"
                  onChange={(e) => setVolume(parseFloat(e.target.value))}
                  className="w-full h-1.5 cursor-pointer"
                  style={{ accentColor: 'var(--theme-1)' }}
                />
              </div>
            </div>

            <div className="flex items-center justify-center gap-2 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
              <span>{currentTrack.albumTitle}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{streamingQuality} kbps</span>
              {sleepTimer.mode !== 'off' && (
                <>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={openSleepTimerInSettings}
                    className="text-amber-600 dark:text-amber-400 font-semibold tabular-nums"
                  >
                    {sleepTimer.mode === 'end_of_track'
                      ? 'Sleep at track end'
                      : `Sleep ${formatTimePadded(sleepTimer.remainingSeconds)}`}
                  </button>
                </>
              )}
            </div>
          </div>
        </motion.div>
      )}

      {/* Lyrics Tab */}
      {panel === 'lyrics' && (
        <motion.div
          key="sub-lyrics"
          custom={panelDir}
          initial={{ x: panelDir * 36, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: panelDir * -36, opacity: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0 overflow-y-auto px-5 py-4 flex flex-col gap-5 no-scrollbar will-change-transform"
        >
          <div className="emboss rounded-2xl p-3 flex items-center gap-3">
            <CoverImage
              src={currentTrack.cover}
              alt={currentTrack.title}
              colors={currentTrack.colors}
              className="w-11 h-11 rounded-xl shrink-0"
            />
            <div className="min-w-0">
              <div className="text-sm font-bold truncate">{currentTrack.title}</div>
              <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                {currentTrack.artist} · Tap a line to jump
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-4 py-2 px-1">
            {currentTrack.lyrics.map((line, i) => {
              const isActive = i === activeLyricIdx;
              return (
                <button
                  key={`${line.time}-${i}`}
                  type="button"
                  onClick={() => seekTo(line.time)}
                  className={`text-left transition-all duration-200 leading-snug ${
                    isActive
                      ? 'text-xl font-bold'
                      : 'text-base font-medium text-neutral-400 dark:text-neutral-500'
                  }`}
                  style={isActive ? { color: 'var(--theme-1)' } : undefined}
                >
                  {line.text}
                </button>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* Queue Tab */}
      {panel === 'queue' && (
        <motion.div
          key="sub-queue"
          custom={panelDir}
          initial={{ x: panelDir * 36, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: panelDir * -36, opacity: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0 overflow-y-auto px-4 py-4 flex flex-col gap-3 no-scrollbar will-change-transform"
        >
          <div className="emboss-sm rounded-2xl px-4 py-3 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold">Up next</h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                {queue.length} tracks in queue
              </p>
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <span>Radio</span>
              <input
                type="checkbox"
                checked={autoplayRadio}
                onChange={(e) => setAutoplayRadio(e.target.checked)}
                className="w-4 h-4 rounded"
                style={{ accentColor: 'var(--theme-1)' }}
              />
            </label>
          </div>

          <div className="flex flex-col gap-2">
            {queue.map((id, i) => {
              const t = getTrackById(id);
              const isCurrent = i === queueIndex;
              return (
                <div
                  key={`${id}-${i}`}
                  onClick={() => jumpToQueueIndex(i)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') jumpToQueueIndex(i);
                  }}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-2xl cursor-pointer transition-all ${
                    isCurrent ? 'emboss-pill' : 'hover:bg-white/40 dark:hover:bg-white/[0.04]'
                  }`}
                >
                  <CoverImage
                    src={t.cover}
                    alt={t.title}
                    colors={t.colors}
                    className="w-10 h-10 rounded-xl shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold truncate">{t.title}</div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                      {t.artist}
                    </div>
                  </div>
                  <span className="text-xs tabular-nums text-neutral-400">
                    {formatDuration(t.duration)}
                  </span>
                  {queue.length > 1 && !isCurrent && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeFromQueue(i);
                      }}
                      aria-label={`Remove ${t.title} from queue`}
                      className="w-9 h-9 flex items-center justify-center rounded-full text-neutral-400 hover:text-rose-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* 5-Band Equalizer Tab */}
      {panel === 'eq' && (
        <motion.div
          key="sub-eq"
          custom={panelDir}
          initial={{ x: panelDir * 36, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: panelDir * -36, opacity: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0 overflow-y-auto px-5 py-4 flex flex-col gap-5 no-scrollbar will-change-transform"
        >
          <div>
            <h3 className="text-sm font-bold">5-Band Equalizer</h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              Live Web Audio frequency shaping
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {EQ_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setEqPreset(preset.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                  eqPresetId === preset.id
                    ? 'theme-gradient text-white theme-glow'
                    : 'emboss-sm text-neutral-700 dark:text-neutral-300'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="emboss rounded-3xl p-4 grid grid-cols-5 gap-2">
            {EQ_BAND_LABELS.map((label, idx) => (
              <div key={label} className="flex flex-col items-center gap-2">
                <span className="text-[11px] font-bold tabular-nums text-neutral-500 dark:text-neutral-400">
                  {eqGains[idx] > 0 ? `+${eqGains[idx]}` : eqGains[idx]}
                </span>
                <div className="h-36 flex items-center justify-center">
                  <input
                    type="range"
                    min={-12}
                    max={12}
                    step={1}
                    value={eqGains[idx]}
                    aria-label={`${label} equalizer band`}
                    onChange={(e) => setEqBand(idx, Number(e.target.value))}
                    className="w-28 -rotate-90 cursor-pointer"
                    style={{ accentColor: 'var(--theme-1)' }}
                  />
                </div>
                <span className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300">
                  {label}
                </span>
              </div>
            ))}
          </div>
        </motion.div>
      )}
        </AnimatePresence>
      </div>
    </div>
  );
};
