import React, { useMemo, useState } from 'react';
import { Clock, Search, X } from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import { ALBUMS, ARTISTS, GENRES, TRACKS } from '../data/catalog';
import { CoverImage } from './CoverImage';
import { TrackRow } from './TrackRow';

const VOCAB_PHRASES = Array.from(
  new Set([
    ...TRACKS.flatMap((t) => [t.title, t.artist, t.albumTitle, t.genre]),
    ...ALBUMS.map((a) => a.title),
  ])
);

const VOCAB_WORDS = Array.from(
  new Set(
    VOCAB_PHRASES.flatMap((p) => p.toLowerCase().split(/[^a-z]+/)).filter((w) => w.length >= 3)
  )
);

function levenshtein(a: string, b: string): number {
  const m = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = m[0];
    m[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = m[j];
      m[j] = Math.min(m[j] + 1, m[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = temp;
    }
  }
  return m[b.length];
}

function getDidYouMean(query: string): string | null {
  const words = query.trim().toLowerCase().split(/\s+/);
  const corrected = words
    .map((w) => {
      if (!w || VOCAB_WORDS.some((v) => v.startsWith(w))) return w;
      let best: string | null = null;
      let bestDist = 99;
      for (const v of VOCAB_WORDS) {
        const d = levenshtein(w, v);
        if (d < bestDist) {
          bestDist = d;
          best = v;
        }
      }
      const maxEdits = w.length > 5 ? 2 : 1;
      return best && bestDist <= maxEdits && bestDist < w.length ? best : w;
    })
    .join(' ');
  return corrected !== query.trim().toLowerCase() ? corrected : null;
}

const GENRE_COLORS: Record<string, [string, string]> = {
  Pop: ['#2563eb', '#38bdf8'],
  Synthwave: ['#ec4899', '#3b82f6'],
  'Alt-R&B': ['#7c3aed', '#4c1d95'],
  Indie: ['#d97706', '#e11d48'],
  Dance: ['#0ea5e9', '#6366f1'],
  'UK Garage': ['#db2777', '#6d28d9'],
};

export const SearchView: React.FC = () => {
  const { recentSearches, addRecentSearch, clearRecentSearches, playTrack, setDetailView } =
    useMusic();
  const [query, setQuery] = useState('');

  const trimmed = query.trim().toLowerCase();
  const suggestion = useMemo(() => (trimmed ? getDidYouMean(trimmed) : null), [trimmed]);
  const effectiveQuery = suggestion || trimmed;

  const matchedTracks = useMemo(() => {
    if (!effectiveQuery) return [];
    return TRACKS.filter((t) =>
      `${t.title} ${t.artist} ${t.albumTitle} ${t.genre}`.toLowerCase().includes(effectiveQuery)
    );
  }, [effectiveQuery]);

  const matchedAlbums = useMemo(() => {
    if (!effectiveQuery) return [];
    return ALBUMS.filter((a) =>
      `${a.title} ${a.artist} ${a.genre}`.toLowerCase().includes(effectiveQuery)
    );
  }, [effectiveQuery]);

  const matchedArtists = useMemo(() => {
    if (!effectiveQuery) return [];
    return ARTISTS.filter((a) => `${a.name} ${a.genre}`.toLowerCase().includes(effectiveQuery));
  }, [effectiveQuery]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) addRecentSearch(query.trim());
  };

  return (
    <div className="flex flex-col gap-5 px-4 py-4 pb-10">
      <div>
        <h1 className="text-2xl font-bold tracking-tight mb-3.5">Search</h1>
        <form onSubmit={handleSubmit} className="relative">
          <Search className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Songs, albums, artists, or moods"
            aria-label="Search music"
            className="emboss-inset w-full h-12 pl-11 pr-11 rounded-full text-sm font-semibold placeholder:text-neutral-400 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center rounded-full text-neutral-400 hover:text-neutral-900 dark:hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </form>
      </div>

      {!trimmed ? (
        <>
          {recentSearches.length > 0 && (
            <section>
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-xs font-bold text-neutral-500 dark:text-neutral-400">
                  Recent searches
                </h2>
                <button
                  type="button"
                  onClick={clearRecentSearches}
                  className="text-xs font-bold text-neutral-500 hover:text-neutral-900 dark:hover:text-white py-1 px-2"
                >
                  Clear
                </button>
              </div>
              <div className="emboss rounded-3xl p-2 flex flex-col gap-1">
                {recentSearches.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="flex items-center gap-3 px-3 py-2.5 text-left text-xs font-semibold rounded-2xl hover:bg-white/50 dark:hover:bg-white/[0.04] transition-colors"
                  >
                    <Clock className="w-4 h-4 text-neutral-400 shrink-0" />
                    <span className="truncate">{term}</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          <section>
            <h2 className="text-xs font-bold text-neutral-500 dark:text-neutral-400 mb-3">
              Browse moods & genres
            </h2>
            <div className="grid grid-cols-2 gap-3">
              {GENRES.map((genre) => {
                const cols = GENRE_COLORS[genre] ?? ['#334155', '#64748b'];
                const count = TRACKS.filter((t) => t.genre === genre).length;
                return (
                  <button
                    key={genre}
                    type="button"
                    onClick={() => {
                      setQuery(genre);
                      addRecentSearch(genre);
                    }}
                    className="emboss p-1 rounded-3xl text-left active:scale-[0.98] transition-transform"
                  >
                    <div
                      className="h-20 rounded-[20px] p-3.5 flex flex-col justify-between text-white"
                      style={{
                        background: `linear-gradient(135deg, ${cols[0]}, ${cols[1]})`,
                      }}
                    >
                      <span className="text-sm font-bold">{genre}</span>
                      <span className="text-[11px] font-medium text-white/80">{count} tracks</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </>
      ) : (
        <div className="flex flex-col gap-5">
          {suggestion && (
            <button
              type="button"
              onClick={() => setQuery(suggestion)}
              className="text-left text-xs font-medium text-neutral-500 dark:text-neutral-400 px-1"
            >
              Did you mean{' '}
              <span className="font-bold underline underline-offset-2" style={{ color: 'var(--theme-1)' }}>
                {suggestion}
              </span>
              ?
            </button>
          )}

          {matchedTracks.length === 0 && matchedAlbums.length === 0 && matchedArtists.length === 0 ? (
            <div className="emboss rounded-3xl py-12 text-center text-xs font-medium text-neutral-500">
              No results found for "{query}".
            </div>
          ) : (
            <>
              {matchedArtists.length > 0 && (
                <section>
                  <h2 className="text-xs font-bold text-neutral-500 dark:text-neutral-400 mb-2.5">
                    Artists
                  </h2>
                  <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
                    {matchedArtists.map((artist) => (
                      <button
                        key={artist.id}
                        type="button"
                        onClick={() => {
                          addRecentSearch(artist.name);
                          setDetailView({ type: 'artist', id: artist.id });
                        }}
                        className="emboss-sm flex items-center gap-2.5 p-2 pr-4 rounded-full shrink-0"
                      >
                        <CoverImage
                          src={artist.cover}
                          alt={artist.name}
                          className="w-10 h-10 rounded-full"
                        />
                        <div className="text-left">
                          <div className="text-xs font-bold">{artist.name}</div>
                          <div className="text-[11px] text-neutral-500">{artist.genre}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {matchedAlbums.length > 0 && (
                <section>
                  <h2 className="text-xs font-bold text-neutral-500 dark:text-neutral-400 mb-2.5">
                    Albums
                  </h2>
                  <div className="grid grid-cols-2 gap-3">
                    {matchedAlbums.map((album) => (
                      <button
                        key={album.id}
                        type="button"
                        onClick={() => {
                          addRecentSearch(album.title);
                          setDetailView({ type: 'album', id: album.id });
                        }}
                        className="text-left group"
                      >
                        <div className="emboss p-1.5 rounded-3xl">
                          <div className="aspect-[3/4] rounded-[20px] overflow-hidden bg-neutral-900">
                            <CoverImage
                              src={album.cover}
                              alt={album.title}
                              colors={album.colors}
                              className="w-full h-full"
                            />
                          </div>
                        </div>
                        <div className="mt-2 px-1 text-xs font-bold truncate">{album.title}</div>
                        <div className="px-1 text-[11px] text-neutral-500 truncate">
                          {album.artist}
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {matchedTracks.length > 0 && (
                <section>
                  <h2 className="text-xs font-bold text-neutral-500 dark:text-neutral-400 mb-2">
                    Songs
                  </h2>
                  <div className="emboss rounded-3xl p-2 flex flex-col gap-1">
                    {matchedTracks.map((track) => (
                      <TrackRow
                        key={track.id}
                        track={track}
                        onPlay={() => {
                          addRecentSearch(track.title);
                          playTrack(
                            track.id,
                            matchedTracks.map((t) => t.id)
                          );
                        }}
                      />
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};
