import React from 'react';
import { Check, Download, Heart, Play, Plus, Trash2 } from 'lucide-react';
import { formatDuration } from '../data/catalog';
import { useMusic } from '../context/MusicContext';
import { Track } from '../types/music';
import { CoverImage } from './CoverImage';

interface TrackRowProps {
  track: Track;
  index?: number;
  showCover?: boolean;
  onPlay: () => void;
  onRemove?: () => void;
  minimal?: boolean;
}

export const TrackRow: React.FC<TrackRowProps> = ({
  track,
  index,
  showCover = true,
  onPlay,
  onRemove,
  minimal = false,
}) => {
  const {
    currentTrack,
    isPlaying,
    likedIds,
    toggleLike,
    downloadedMap,
    downloadingIds,
    downloadTrack,
    openPlaylistSheet,
  } = useMusic();

  const isCurrent = currentTrack.id === track.id;
  const isLiked = likedIds.includes(track.id);
  const isDownloaded = Boolean(downloadedMap[track.id]);
  const isDownloading = downloadingIds.includes(track.id);

  return (
    <div
      onClick={onPlay}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onPlay();
        }
      }}
      className={`group flex items-center gap-3 px-2.5 py-2 rounded-2xl transition-all cursor-pointer min-h-[54px] ${
        isCurrent ? 'emboss-inset' : 'hover:bg-white/40 dark:hover:bg-white/[0.04]'
      }`}
    >
      {showCover ? (
        <div className="relative w-11 h-11 rounded-2xl overflow-hidden shrink-0 bg-neutral-200 dark:bg-neutral-800 shadow-xs">
          <CoverImage src={track.cover} fallbackSrc={track.fallbackCover} alt={track.title} colors={track.colors} className="w-full h-full" />
          {isCurrent && (
            <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
              {isPlaying ? (
                <div className="flex items-end gap-[2px] h-3.5">
                  <span className="w-[2.5px] bg-white rounded-full animate-pulse h-3" />
                  <span className="w-[2.5px] bg-white rounded-full animate-pulse h-2" />
                  <span className="w-[2.5px] bg-white rounded-full animate-pulse h-3.5" />
                </div>
              ) : (
                <Play className="w-4 h-4 text-white fill-white" />
              )}
            </div>
          )}
        </div>
      ) : (
        <div
          className="w-7 text-center shrink-0 tabular-nums text-xs font-bold text-neutral-400 dark:text-neutral-500"
          style={isCurrent ? { color: 'var(--theme-1)' } : undefined}
        >
          {isCurrent ? (
            <Play className="w-3.5 h-3.5 mx-auto fill-current" />
          ) : (
            index !== undefined ? index + 1 : track.trackNumber
          )}
        </div>
      )}

      <div className="flex-1 min-w-0">
        <div
          className="text-[13px] font-bold truncate"
          style={isCurrent ? { color: 'var(--theme-1)' } : undefined}
        >
          {track.title}
        </div>
        {!minimal && (
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-neutral-500 dark:text-neutral-400 truncate">
            <span className="truncate">{track.artist}</span>
            <span aria-hidden="true">·</span>
            <span>{track.genre}</span>
            {isDownloaded && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Offline</span>
              </>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
        {!minimal && (
          <>
            <button
              type="button"
              onClick={() => toggleLike(track.id)}
              aria-label={isLiked ? `Unlike ${track.title}` : `Like ${track.title}`}
              className={`w-9 h-9 flex items-center justify-center rounded-full ${
                isLiked ? 'text-rose-500' : 'text-neutral-400 hover:text-neutral-700 dark:hover:text-white'
              }`}
            >
              <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => downloadTrack(track.id)}
              aria-label={isDownloaded ? `${track.title} downloaded` : `Download ${track.title}`}
              className={`w-9 h-9 flex items-center justify-center rounded-full ${
                isDownloaded
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : isDownloading
                  ? 'text-neutral-500 animate-pulse'
                  : 'text-neutral-400 hover:text-neutral-700 dark:hover:text-white'
              }`}
            >
              {isDownloaded ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => openPlaylistSheet(track.id)}
              aria-label={`Add ${track.title} to playlist`}
              className="w-9 h-9 flex items-center justify-center rounded-full text-neutral-400 hover:text-neutral-700 dark:hover:text-white"
            >
              <Plus className="w-4 h-4" />
            </button>
          </>
        )}

        {onRemove && (
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove ${track.title}`}
            className="w-9 h-9 flex items-center justify-center rounded-full text-neutral-400 hover:text-rose-500"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}

        <span className="ml-1 w-9 text-right text-[11px] font-semibold tabular-nums text-neutral-400 dark:text-neutral-500">
          {formatDuration(track.duration)}
        </span>
      </div>
    </div>
  );
};
