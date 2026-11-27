import React, { useEffect, useRef, useState } from 'react';
import { Pause, Pin, Play } from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import { Track } from '../types/music';
import { CoverImage } from './CoverImage';

interface SpeedDialWheelProps {
  tracks: Track[];
}

export const SpeedDialWheel: React.FC<SpeedDialWheelProps> = ({ tracks }) => {
  const { currentTrack, isPlaying, playTrack, togglePlay, pinnedSpeedDialIds, togglePinSpeedDial } =
    useMusic();

  const count = tracks.length;
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [dragOffset, setDragOffset] = useState(0); // continuous offset in item units during drag
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pointerStartY = useRef<number | null>(null);
  const movedDuringDrag = useRef(false);

  // Sync wheel focus when current track changes externally
  useEffect(() => {
    const idx = tracks.findIndex((t) => t.id === currentTrack.id);
    if (idx >= 0) setSelectedIndex(idx);
  }, [currentTrack.id, tracks]);

  const wrapIndex = (idx: number) => ((idx % count) + count) % count;

  const shortestDelta = (i: number, center: number) => {
    let d = i - center;
    if (d > count / 2) d -= count;
    if (d < -count / 2) d += count;
    return d;
  };

  const virtualCenter = selectedIndex - dragOffset;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Do not hijack button clicks
    if ((e.target as HTMLElement).closest('button')) return;
    pointerStartY.current = e.clientY;
    movedDuringDrag.current = false;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerStartY.current === null) return;
    const dy = e.clientY - pointerStartY.current;
    if (Math.abs(dy) > 6) movedDuringDrag.current = true;
    setDragOffset(dy / 74);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerStartY.current === null) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const stepped = Math.round(dragOffset);
    if (stepped !== 0) {
      setSelectedIndex((prev) => wrapIndex(prev - stepped));
    }
    setDragOffset(0);
    pointerStartY.current = null;
  };

  // Smooth wheel scroll inside Speed Dial
  const wheelLockRef = useRef(0);
  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const now = performance.now();
    if (now - wheelLockRef.current < 130) return;
    if (Math.abs(e.deltaY) < 12) return;
    wheelLockRef.current = now;
    setSelectedIndex((prev) => wrapIndex(prev + (e.deltaY > 0 ? 1 : -1)));
  };

  if (count === 0) return null;

  const centeredTrack = tracks[wrapIndex(selectedIndex)];

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onWheel={handleWheel}
      role="listbox"
      aria-label="Speed dial recently played"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          setSelectedIndex((prev) => wrapIndex(prev + 1));
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          setSelectedIndex((prev) => wrapIndex(prev - 1));
        } else if (e.key === 'Enter') {
          e.preventDefault();
          playTrack(centeredTrack.id);
        }
      }}
      className="relative h-[376px] w-full overflow-hidden touch-pan-x select-none focus-visible:outline-none"
    >
      {/* Subtle curved guide arc behind discs */}
      <svg
        viewBox="0 0 380 376"
        aria-hidden="true"
        className="absolute inset-0 w-full h-full pointer-events-none opacity-45 dark:opacity-25"
      >
        <path
          d="M 215 -10 Q -24 188 215 386"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeDasharray="4 6"
          className="text-neutral-300 dark:text-white/20"
        />
      </svg>

      {tracks.map((track, idx) => {
        const delta = shortestDelta(idx, virtualCenter);
        if (Math.abs(delta) > 2.95) return null;

        const absDelta = Math.abs(delta);
        const isCenter = absDelta < 0.35;
        const isCurrent = currentTrack.id === track.id;
        const isThisPlaying = isCurrent && isPlaying;
        const isPinned = pinnedSpeedDialIds.includes(track.id);

        // True orbital curve matching the inspiration image:
        // center item sits left-aligned (x ~ 12px); top & bottom curve rightward
        const yCenter = 188 + delta * 76;
        const xOffset = 10 + Math.pow(absDelta, 1.58) * 42;
        const scale = Math.max(0.76, 1 - absDelta * 0.085);
        const opacity = Math.max(0.14, 1 - absDelta * 0.31);
        const zIndex = Math.round(30 - absDelta * 10);

        return (
          <div
            key={track.id}
            style={{
              top: `${yCenter}px`,
              left: `${xOffset}px`,
              right: isCenter ? '10px' : '12px',
              transform: `translateY(-50%) scale(${scale})`,
              transformOrigin: 'left center',
              opacity,
              zIndex,
            }}
            onClick={() => {
              if (movedDuringDrag.current) return;
              if (isCenter) {
                if (isCurrent) togglePlay();
                else playTrack(track.id);
              } else {
                setSelectedIndex(idx);
                playTrack(track.id);
              }
            }}
            role="option"
            aria-selected={isCenter}
            className={`absolute flex items-center gap-3.5 cursor-pointer transition-[top,left,transform,opacity] duration-300 ease-out ${
              isCenter
                ? 'emboss-pill rounded-full p-2 pr-3'
                : 'py-1 px-1'
            }`}
          >
            {/* Circular Embossed Album Disc */}
            <div
              className={`relative rounded-full overflow-hidden shrink-0 transition-all duration-300 ${
                isCenter
                  ? 'w-14 h-14 ring-2 ring-white dark:ring-white/20 shadow-md'
                  : 'w-12 h-12 ring-2 ring-white/80 dark:ring-white/10 shadow-sm'
              }`}
            >
              <CoverImage
                src={track.cover}
                fallbackSrc={track.fallbackCover}
                alt={track.title}
                colors={track.colors}
                className="w-full h-full"
              />
              {/* Subtle vinyl center hole on disc */}
              <div className="absolute inset-[42%] rounded-full bg-white/85 dark:bg-neutral-900/90 shadow-inner pointer-events-none" />
            </div>

            {/* Title & Artist */}
            <div className="flex-1 min-w-0">
              <div
                className={`truncate leading-tight ${
                  isCenter
                    ? 'text-[15px] font-bold text-neutral-950 dark:text-white'
                    : 'text-[14px] font-semibold text-neutral-800 dark:text-neutral-200'
                }`}
              >
                {track.title}
              </div>
              <div className="text-[12px] font-medium text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                {track.artist}
              </div>
            </div>

            {/* Embossed Play Button on Focused Center Pill */}
            {isCenter && (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    togglePinSpeedDial(track.id);
                  }}
                  aria-label={isPinned ? 'Unpin from Speed Dial' : 'Pin to Speed Dial'}
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                    isPinned
                      ? 'text-neutral-900 dark:text-white'
                      : 'text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200'
                  }`}
                >
                  <Pin className={`w-3.5 h-3.5 ${isPinned ? 'fill-current' : ''}`} />
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isCurrent) togglePlay();
                    else playTrack(track.id);
                  }}
                  className={`h-9 px-4 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 ${
                    isThisPlaying
                      ? 'theme-gradient text-white theme-glow'
                      : 'emboss-sm text-neutral-900 dark:text-white'
                  }`}
                >
                  {isThisPlaying ? (
                    <>
                      <Pause className="w-3.5 h-3.5 fill-current" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Play</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
