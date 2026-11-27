import React from 'react';
import { Pin } from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import { Track } from '../types/music';
import { CoverImage } from './CoverImage';

interface SpeedDialTilesProps {
  tracks: Track[];
}

export const SpeedDialTiles: React.FC<SpeedDialTilesProps> = ({ tracks }) => {
  const { currentTrack, isPlaying, playTrack, togglePlay, pinnedSpeedDialIds, togglePinSpeedDial } =
    useMusic();

  return (
    <div className="grid grid-cols-3 gap-2.5 px-2">
      {tracks.slice(0, 9).map((track) => {
        const isCurrent = currentTrack.id === track.id;
        const isThisPlaying = isCurrent && isPlaying;
        const isPinned = pinnedSpeedDialIds.includes(track.id);

        return (
          <div
            key={track.id}
            onClick={() => {
              if (isCurrent) togglePlay();
              else playTrack(track.id);
            }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                if (isCurrent) togglePlay();
                else playTrack(track.id);
              }
            }}
            className="emboss p-1 rounded-2xl cursor-pointer active:scale-[0.97] transition-transform"
            style={
              isCurrent
                ? {
                    boxShadow:
                      '0 0 0 2px var(--theme-1), -3px -3px 8px var(--emboss-light), 4px 5px 12px var(--emboss-dark)',
                  }
                : undefined
            }
          >
            <div className="relative aspect-square rounded-xl overflow-hidden bg-neutral-900">
              <CoverImage
                src={track.cover}
                fallbackSrc={track.fallbackCover}
                alt={track.title}
                colors={track.colors}
                className="w-full h-full"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/10" />

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  togglePinSpeedDial(track.id);
                }}
                aria-label={isPinned ? `Unpin ${track.title}` : `Pin ${track.title}`}
                className={`absolute top-1.5 right-1.5 w-6 h-6 rounded-full flex items-center justify-center backdrop-blur-md transition-opacity ${
                  isPinned
                    ? 'bg-white text-neutral-950 opacity-100'
                    : 'bg-black/40 text-white/75 opacity-80'
                }`}
              >
                <Pin className={`w-3 h-3 ${isPinned ? 'fill-current' : ''}`} />
              </button>

              {isThisPlaying && (
                <div className="absolute top-1.5 left-1.5 flex items-end gap-[2px] h-3 px-1.5 py-0.5 rounded-md bg-black/50 backdrop-blur-sm">
                  <span className="w-[2px] bg-white rounded-full animate-pulse h-2" />
                  <span className="w-[2px] bg-white rounded-full animate-pulse h-1.5" />
                  <span className="w-[2px] bg-white rounded-full animate-pulse h-2.5" />
                </div>
              )}

              <div className="absolute inset-x-1.5 bottom-1.5 text-left">
                <div className="text-[11px] font-bold text-white truncate leading-tight">
                  {track.title}
                </div>
                <div className="text-[10px] font-medium text-white/75 truncate">
                  {track.artist}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
