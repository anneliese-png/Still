import React from 'react';
import { ChevronRight, Clock, Download, Heart, ListMusic, Plus } from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import { ARTISTS, getTrackById } from '../data/catalog';
import { CoverImage } from './CoverImage';

export const LibraryView: React.FC = () => {
  const {
    likedIds,
    downloadedMap,
    recentlyPlayed,
    playlists,
    followedArtistIds,
    setDetailView,
    openPlaylistSheet,
  } = useMusic();

  const downloadCount = Object.keys(downloadedMap).length;
  const followedArtists = ARTISTS.filter((a) => followedArtistIds.includes(a.id));

  return (
    <div className="flex flex-col gap-6 px-4 py-4 pb-10">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">Library</h1>
        <button
          type="button"
          onClick={() => openPlaylistSheet('__new__')}
          className="theme-gradient theme-glow h-10 px-4 rounded-full text-white text-xs font-bold flex items-center gap-1.5 active:scale-95 transition-transform whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>New playlist</span>
        </button>
      </div>

      {/* Smart Collections */}
      <div className="emboss rounded-3xl p-2 flex flex-col gap-1">
        <button
          type="button"
          onClick={() => setDetailView({ type: 'liked' })}
          className="flex items-center gap-3.5 px-3 py-3 rounded-2xl hover:bg-white/40 dark:hover:bg-white/[0.04] transition-colors text-left"
        >
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-rose-500 to-pink-400 text-white flex items-center justify-center shrink-0 shadow-sm">
            <Heart className="w-5 h-5 fill-current" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-bold">Liked Songs</div>
            <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              {likedIds.length} {likedIds.length === 1 ? 'song' : 'songs'}
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-neutral-400" />
        </button>

        <button
          type="button"
          onClick={() => setDetailView({ type: 'downloads' })}
          className="flex items-center gap-3.5 px-3 py-3 rounded-2xl hover:bg-white/40 dark:hover:bg-white/[0.04] transition-colors text-left"
        >
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-slate-700 to-slate-500 text-white flex items-center justify-center shrink-0 shadow-sm">
            <Download className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-bold">Offline Downloads</div>
            <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              {downloadCount} {downloadCount === 1 ? 'song' : 'songs'} cached
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-neutral-400" />
        </button>

        <button
          type="button"
          onClick={() => setDetailView({ type: 'recents' })}
          className="flex items-center gap-3.5 px-3 py-3 rounded-2xl hover:bg-white/40 dark:hover:bg-white/[0.04] transition-colors text-left"
        >
          <div className="theme-gradient w-11 h-11 rounded-2xl text-white flex items-center justify-center shrink-0 shadow-sm">
            <Clock className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-bold">Recently Played</div>
            <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              {recentlyPlayed.length} tracks in history
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-neutral-400" />
        </button>
      </div>

      {/* Custom Playlists */}
      <section>
        <h2 className="text-sm font-bold text-neutral-600 dark:text-neutral-300 mb-2.5">
          Your playlists
        </h2>
        {playlists.length === 0 ? (
          <div className="emboss rounded-3xl py-8 text-center text-xs font-medium text-neutral-500">
            No playlists yet. Create one to collect your favorite tracks.
          </div>
        ) : (
          <div className="emboss rounded-3xl p-2 flex flex-col gap-1">
            {playlists.map((pl) => {
              const firstTrack = pl.trackIds[0] ? getTrackById(pl.trackIds[0]) : null;
              return (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => setDetailView({ type: 'playlist', id: pl.id })}
                  className="flex items-center gap-3.5 px-3 py-3 rounded-2xl hover:bg-white/40 dark:hover:bg-white/[0.04] transition-colors text-left"
                >
                  <div
                    className="w-11 h-11 rounded-2xl overflow-hidden shrink-0 flex items-center justify-center text-white shadow-sm"
                    style={{
                      background: `linear-gradient(135deg, ${pl.colors[0]}, ${pl.colors[1]})`,
                    }}
                  >
                    {firstTrack ? (
                      <CoverImage
                        src={firstTrack.cover}
                        alt={pl.name}
                        colors={pl.colors}
                        className="w-full h-full"
                      />
                    ) : (
                      <ListMusic className="w-5 h-5" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold truncate">{pl.name}</div>
                    <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                      {pl.trackIds.length} {pl.trackIds.length === 1 ? 'song' : 'songs'}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-neutral-400" />
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Followed Artists */}
      {followedArtists.length > 0 && (
        <section>
          <h2 className="text-sm font-bold text-neutral-600 dark:text-neutral-300 mb-2.5">
            Followed artists
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {followedArtists.map((artist) => (
              <button
                key={artist.id}
                type="button"
                onClick={() => setDetailView({ type: 'artist', id: artist.id })}
                className="emboss flex items-center gap-2.5 p-2.5 rounded-3xl text-left active:scale-[0.98] transition-transform"
              >
                <CoverImage
                  src={artist.cover}
                  alt={artist.name}
                  className="w-11 h-11 rounded-full shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">{artist.name}</div>
                  <div className="text-[11px] font-medium text-neutral-500 truncate">
                    {artist.genre}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
