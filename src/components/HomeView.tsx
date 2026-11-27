import React, { useMemo, useState } from 'react';
import { ChevronRight, Moon, Play, Sun } from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import { ALBUMS, ARTISTS, CURATED_MIXES, GENRES, TRACKS } from '../data/catalog';
import { Genre } from '../types/music';
import { CoverImage } from './CoverImage';
import { SpeedDialTiles } from './SpeedDialTiles';
import { SpeedDialWheel } from './SpeedDialWheel';
import { TrackRow } from './TrackRow';

export const HomeView: React.FC = () => {
  const { speedDialTracks, speedDialStyle, playCollection, setDetailView } = useMusic();

  const [selectedGenre, setSelectedGenre] = useState<'All' | Genre>('All');

  const hour = new Date().getHours();
  const greeting =
    hour < 5
      ? 'Good evening'
      : hour < 12
      ? 'Good morning'
      : hour < 18
      ? 'Good afternoon'
      : 'Good evening';
  const isNight = hour < 6 || hour >= 18;

  const filteredTracks = useMemo(() => {
    if (selectedGenre === 'All') return TRACKS;
    return TRACKS.filter((t) => t.genre === selectedGenre);
  }, [selectedGenre]);

  const popularTracks = useMemo(() => {
    return [...filteredTracks].sort((a, b) => b.plays - a.plays).slice(0, 5);
  }, [filteredTracks]);

  const filteredAlbums = useMemo(() => {
    if (selectedGenre === 'All') return ALBUMS;
    return ALBUMS.filter(
      (a) =>
        a.genre === selectedGenre ||
        a.trackIds.some((id) => filteredTracks.some((t) => t.id === id))
    );
  }, [selectedGenre, filteredTracks]);

  return (
    <div className="flex flex-col gap-6 px-4 py-4 pb-10">
      {/* Greeting + Genre Chips */}
      <div className="flex flex-col gap-3.5">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-500 dark:text-neutral-400">
              {isNight ? (
                <Moon className="w-3.5 h-3.5" style={{ color: 'var(--theme-1)' }} />
              ) : (
                <Sun className="w-3.5 h-3.5 text-amber-500" />
              )}
              <span>{greeting}</span>
            </div>
            <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-neutral-900 dark:text-white">
              Explore
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setDetailView({ type: 'recents' })}
            className="emboss-sm h-9 px-3.5 rounded-full text-xs font-semibold text-neutral-700 dark:text-neutral-200 flex items-center gap-1 active:scale-95 transition-transform"
          >
            <span>History</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 -mx-4 px-4">
          {(['All', ...GENRES] as const).map((g) => {
            const active = selectedGenre === g;
            return (
              <button
                key={g}
                type="button"
                onClick={() => setSelectedGenre(g)}
                className={`px-4 py-2 rounded-full text-xs font-semibold transition-all whitespace-nowrap shrink-0 min-h-[38px] ${
                  active
                    ? 'theme-gradient text-white theme-glow'
                    : 'emboss-sm text-neutral-600 dark:text-neutral-300'
                }`}
              >
                {g}
              </button>
            );
          })}
        </div>
      </div>

      {/* Speed Dial (Wheel or 3x3 Tiles based on Settings) */}
      <section aria-labelledby="speed-dial-heading" className="-mx-2">
        <div className="flex items-baseline justify-between px-2 mb-2">
          <h2 id="speed-dial-heading" className="text-sm font-bold tracking-tight">
            Speed dial
          </h2>
          <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
            {speedDialStyle === 'wheel' ? 'Recently played · Drag or tap' : 'Recently played · 3×3'}
          </span>
        </div>

        {speedDialStyle === 'wheel' ? (
          <SpeedDialWheel tracks={speedDialTracks} />
        ) : (
          <SpeedDialTiles tracks={speedDialTracks} />
        )}
      </section>

      {/* Featured Albums */}
      <section aria-labelledby="albums-heading">
        <div className="flex items-center justify-between mb-3">
          <h2 id="albums-heading" className="text-base font-bold tracking-tight">
            Albums
          </h2>
        </div>

        <div className="flex gap-3.5 overflow-x-auto no-scrollbar -mx-4 px-4 pb-2">
          {filteredAlbums.map((album) => (
            <div
              key={album.id}
              onClick={() => setDetailView({ type: 'album', id: album.id })}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setDetailView({ type: 'album', id: album.id });
                }
              }}
              className="group shrink-0 w-36 cursor-pointer"
            >
              <div className="emboss p-1.5 rounded-3xl">
                <div className="relative aspect-[3/4] rounded-[20px] overflow-hidden bg-neutral-900">
                  <CoverImage
                    src={album.cover}
                    alt={album.title}
                    colors={album.colors}
                    className="w-full h-full transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      playCollection(album.trackIds, 0, false);
                    }}
                    aria-label={`Play ${album.title}`}
                    className="theme-gradient text-white absolute bottom-2 right-2 w-9 h-9 rounded-full flex items-center justify-center shadow-lg active:scale-90 transition-transform"
                  >
                    <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                  </button>
                </div>
              </div>
              <div className="mt-2 px-1 text-xs font-bold truncate text-neutral-900 dark:text-neutral-100">
                {album.title}
              </div>
              <div className="px-1 text-[11px] font-medium text-neutral-500 dark:text-neutral-400 truncate">
                {album.artist} · {album.year}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Curated Mixes */}
      <section aria-labelledby="mixes-heading">
        <h2 id="mixes-heading" className="text-base font-bold tracking-tight mb-3">
          Made for you
        </h2>
        <div className="flex flex-col gap-3">
          {CURATED_MIXES.map((mix) => (
            <div
              key={mix.id}
              onClick={() => setDetailView({ type: 'mix', id: mix.id })}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setDetailView({ type: 'mix', id: mix.id });
                }
              }}
              className="emboss flex items-center gap-3 p-2.5 rounded-3xl cursor-pointer active:scale-[0.99] transition-transform"
            >
              <div className="w-14 h-14 rounded-2xl overflow-hidden shrink-0">
                <CoverImage
                  src={mix.cover}
                  alt={mix.title}
                  colors={mix.colors}
                  className="w-full h-full"
                />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-bold truncate">{mix.title}</div>
                <div className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                  {mix.subtitle}
                </div>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  playCollection(mix.trackIds, 0, false);
                }}
                aria-label={`Play ${mix.title}`}
                className="emboss-sm w-10 h-10 rounded-full flex items-center justify-center shrink-0 mr-1 text-neutral-900 dark:text-white active:scale-90 transition-transform"
              >
                <Play className="w-4 h-4 fill-current ml-0.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Popular Tracks */}
      <section aria-labelledby="popular-heading">
        <h2 id="popular-heading" className="text-base font-bold tracking-tight mb-3">
          {selectedGenre === 'All' ? 'Popular right now' : `Popular in ${selectedGenre}`}
        </h2>
        <div className="emboss rounded-3xl p-2 flex flex-col gap-1">
          {popularTracks.map((track) => (
            <TrackRow
              key={track.id}
              track={track}
              onPlay={() =>
                playCollection(
                  popularTracks.map((t) => t.id),
                  popularTracks.findIndex((t) => t.id === track.id),
                  false
                )
              }
            />
          ))}
        </div>
      </section>

      {/* Artists */}
      <section aria-labelledby="artists-heading">
        <h2 id="artists-heading" className="text-base font-bold tracking-tight mb-3">
          Artists
        </h2>
        <div className="flex items-center gap-4 overflow-x-auto no-scrollbar -mx-4 px-4 pb-2">
          {ARTISTS.map((artist) => (
            <button
              key={artist.id}
              type="button"
              onClick={() => setDetailView({ type: 'artist', id: artist.id })}
              className="flex flex-col items-center gap-2 shrink-0 w-22 text-center active:scale-95 transition-transform"
            >
              <div className="emboss p-1 rounded-full">
                <div className="w-18 h-18 rounded-full overflow-hidden">
                  <CoverImage src={artist.cover} alt={artist.name} className="w-full h-full" />
                </div>
              </div>
              <div className="w-full">
                <div className="text-xs font-bold truncate">{artist.name}</div>
                <div className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 truncate">
                  {artist.genre}
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
