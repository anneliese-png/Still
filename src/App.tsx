import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Home, Library, Moon, Pause, Play, Search, Settings, SkipForward } from 'lucide-react';
import { CoverImage } from './components/CoverImage';
import { DetailPage } from './components/DetailPage';
import { HomeView } from './components/HomeView';
import { LibraryView } from './components/LibraryView';
import { NowPlayingView } from './components/NowPlayingView';
import { PlaylistSheet } from './components/PlaylistSheet';
import { SearchView } from './components/SearchView';
import { SettingsView } from './components/SettingsView';
import { MainTab, MusicProvider, useMusic } from './context/MusicContext';
import { formatTimePadded } from './data/catalog';

const NAV_ITEMS: { id: MainTab; label: string; Icon: React.FC<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'search', label: 'Search', Icon: Search },
  { id: 'library', label: 'Library', Icon: Library },
  { id: 'settings', label: 'Settings', Icon: Settings },
];

const TAB_ORDER: MainTab[] = ['home', 'search', 'library', 'settings'];

const tabVariants = {
  enter: (dir: number) => ({
    x: dir > 0 ? 44 : -44,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (dir: number) => ({
    x: dir > 0 ? -44 : 44,
    opacity: 0,
  }),
};

const detailVariants = {
  enter: { x: 52, opacity: 0 },
  center: { x: 0, opacity: 1 },
  exit: { x: 52, opacity: 0 },
};

const SCREEN_TRANSITION = {
  duration: 0.28,
  ease: [0.22, 1, 0.36, 1] as const,
};

const AppShell: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    detailView,
    nowPlayingOpen,
    setNowPlayingOpen,
    currentTrack,
    isPlaying,
    position,
    playableDuration,
    togglePlay,
    nextTrack,
    sleepTimer,
  } = useMusic();

  const prevTabRef = useRef<MainTab>(activeTab);
  const direction =
    TAB_ORDER.indexOf(activeTab) >= TAB_ORDER.indexOf(prevTabRef.current) ? 1 : -1;

  useEffect(() => {
    prevTabRef.current = activeTab;
  }, [activeTab]);

  // Spacebar play/pause shortcut when not typing
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable ||
          target.getAttribute('role') === 'slider')
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [togglePlay]);

  const progressPct =
    playableDuration > 0 ? Math.min(100, (position / playableDuration) * 100) : 0;

  const detailKey = detailView
    ? `detail-${detailView.type}-${'id' in detailView ? detailView.id : ''}`
    : null;

  return (
    <div className="relative h-screen w-full flex items-center justify-center bg-[var(--surface)] text-neutral-900 dark:text-neutral-100 overflow-hidden sm:p-4">
      {/* Outer Ambient Theme Backdrop for Desktop Preview */}
      <div
        aria-hidden="true"
        className="hidden sm:block pointer-events-none fixed inset-0 opacity-35 dark:opacity-25 transition-colors duration-700"
        style={{
          background:
            'radial-gradient(circle at 20% 20%, rgba(var(--theme-rgb), 0.32), transparent 52%), radial-gradient(circle at 80% 80%, rgba(var(--theme2-rgb), 0.28), transparent 52%)',
        }}
      />

      {/* Mobile App Container */}
      <div className="relative w-full h-full sm:max-w-[430px] sm:h-[min(880px,95vh)] sm:rounded-[38px] sm:emboss bg-[var(--surface)] flex flex-col overflow-hidden">
        {/* Inner Theme-Tinted Ambient Glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-20 w-72 h-72 rounded-full blur-3xl opacity-25 dark:opacity-20 transition-colors duration-700"
          style={{ background: 'var(--theme-1)' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/3 -right-24 w-64 h-64 rounded-full blur-3xl opacity-20 dark:opacity-15 transition-colors duration-700"
          style={{ background: 'var(--theme-2)' }}
        />

        {/* Compact Top Bar with Smooth Height/Fade */}
        <AnimatePresence initial={false}>
          {!detailView && (
            <motion.header
              key="app-header"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 48, opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={SCREEN_TRANSITION}
              className="relative z-10 px-4 pt-safe flex items-center justify-between shrink-0 overflow-hidden"
            >
              <span className="text-base font-extrabold tracking-tight">Still</span>

              <div className="flex items-center gap-2">
                {sleepTimer.mode !== 'off' && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('settings')}
                    className="emboss-sm flex items-center gap-1.5 text-[11px] font-bold tabular-nums px-2.5 py-1 rounded-full"
                    style={{ color: 'var(--theme-1)' }}
                  >
                    <Moon className="w-3 h-3" />
                    <span>
                      {sleepTimer.mode === 'end_of_track'
                        ? 'Track end'
                        : formatTimePadded(sleepTimer.remainingSeconds)}
                    </span>
                  </button>
                )}
              </div>
            </motion.header>
          )}
        </AnimatePresence>

        {/* Smooth Cross-Sliding Scrollable View Stage */}
        <main className="relative z-10 flex-1 min-h-0 overflow-hidden">
          <AnimatePresence initial={false} custom={direction} mode="sync">
            {detailView && detailKey ? (
              <motion.div
                key={detailKey}
                variants={detailVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={SCREEN_TRANSITION}
                className="absolute inset-0 overflow-y-auto no-scrollbar will-change-transform"
              >
                <DetailPage view={detailView} />
              </motion.div>
            ) : (
              <motion.div
                key={activeTab}
                custom={direction}
                variants={tabVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={SCREEN_TRANSITION}
                className="absolute inset-0 overflow-y-auto no-scrollbar will-change-transform"
              >
                {activeTab === 'home' && <HomeView />}
                {activeTab === 'search' && <SearchView />}
                {activeTab === 'library' && <LibraryView />}
                {activeTab === 'settings' && <SettingsView />}
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* Bottom Dock: Embossed Mini Player + Bottom Tab Bar */}
        <div className="relative z-20 shrink-0 px-3 pt-1 pb-2 pb-safe flex flex-col gap-2 bg-gradient-to-t from-[var(--surface)] via-[var(--surface)]/95 to-transparent">
          {/* Embossed Mini Player Pill */}
          <div
            onClick={() => setNowPlayingOpen(true)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter') setNowPlayingOpen(true);
            }}
            aria-label="Open Now Playing"
            className="emboss-pill relative flex items-center gap-3 px-2.5 py-1.5 rounded-full cursor-pointer overflow-hidden active:scale-[0.99] transition-transform"
          >
            {/* Slim theme progress bar along bottom inside pill */}
            <div className="absolute bottom-0 inset-x-5 h-[2.5px] rounded-full bg-neutral-300/50 dark:bg-white/10 overflow-hidden">
              <div
                className="theme-gradient h-full transition-all duration-150"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="relative w-10 h-10 rounded-full overflow-hidden shrink-0 ring-2 ring-white/80 dark:ring-white/15">
              <CoverImage
                src={currentTrack.cover}
                fallbackSrc={currentTrack.fallbackCover}
                alt={currentTrack.title}
                colors={currentTrack.colors}
                className="w-full h-full"
              />
            </div>

            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold truncate leading-tight">{currentTrack.title}</div>
              <div className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 truncate">
                {currentTrack.artist}
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="theme-gradient theme-glow w-9 h-9 flex items-center justify-center rounded-full text-white active:scale-90 transition-transform"
              >
                {isPlaying ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                )}
              </button>
              <button
                type="button"
                onClick={nextTrack}
                aria-label="Next track"
                className="w-9 h-9 flex items-center justify-center rounded-full text-neutral-700 dark:text-neutral-300 active:scale-90 transition-transform"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Embossed Bottom Tab Navigation with Gliding Pill */}
          <nav
            aria-label="Main mobile navigation"
            className="emboss grid grid-cols-4 rounded-full p-1 h-14 relative"
          >
            {NAV_ITEMS.map(({ id, label, Icon }) => {
              const active = activeTab === id && !detailView;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`relative flex flex-col items-center justify-center gap-0.5 rounded-full transition-colors duration-200 ${
                    active
                      ? 'font-bold'
                      : 'text-neutral-400 dark:text-neutral-500 font-semibold'
                  }`}
                  style={active ? { color: 'var(--theme-1)' } : undefined}
                >
                  {active && (
                    <motion.div
                      layoutId="bottom-tab-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="emboss-inset absolute inset-0 rounded-full -z-0"
                    />
                  )}
                  <Icon className="relative z-10 w-4 h-4" />
                  <span className="relative z-10 text-[10px] tracking-tight">{label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Slide-Up Full Now Playing Sheet inside Mobile App */}
        <div
          className={`absolute inset-0 z-50 transition-transform duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${
            nowPlayingOpen ? 'translate-y-0' : 'translate-y-full pointer-events-none'
          }`}
          aria-hidden={!nowPlayingOpen}
        >
          <NowPlayingView onClose={() => setNowPlayingOpen(false)} />
        </div>
      </div>

      {/* Add to Playlist / New Playlist Modal + Global Toast */}
      <PlaylistSheet />
    </div>
  );
};

export default function App() {
  return (
    <MusicProvider>
      <AppShell />
    </MusicProvider>
  );
}
