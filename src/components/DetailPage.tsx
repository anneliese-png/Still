import React from 'react';
import {
  ArrowLeft,
  Check,
  Download,
  ListMusic,
  Play,
  Shuffle,
  Trash2,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { DetailView, useMusic } from '../context/MusicContext';
import {
  CURATED_MIXES,
  formatDuration,
  getAlbumById,
  getArtistById,
  getTrackById,
  TRACKS,
} from '../data/catalog';
import { Track } from '../types/music';
import { CoverImage } from './CoverImage';
import { TrackRow } from './TrackRow';

interface DetailPageProps {
  view: Exclude<DetailView, null>;
}

export const DetailPage: React.FC<DetailPageProps> = ({ view }) => {
  const {
    setDetailView,
    playCollection,
    likedIds,
    downloadedMap,
    downloadTrack,
    recentlyPlayed,
    playlists,
    deletePlaylist,
    toggleTrackInPlaylist,
    followedArtistIds,
    toggleFollowArtist,
    addToQueue,
    showToast,
  } = useMusic();

  let title = '';
  let subtitle = '';
  let description = '';
  let cover = TRACKS[0].cover;
  let colors: [string, string] = TRACKS[0].colors;
  let tracks: Track[] = [];
  let isAlbum = false;
  let artistId: string | null = null;
  let playlistId: string | null = null;

  if (view.type === 'album') {
    const album = getAlbumById(view.id);
    if (album) {
      isAlbum = true;
      title = album.title;
      subtitle = `${album.artist} · ${album.year}`;
      description = album.description;
      cover = album.cover;
      colors = album.colors;
      tracks = album.trackIds.map(getTrackById);
      artistId = album.artistId;
    }
  } else if (view.type === 'artist') {
    const artist = getArtistById(view.id);
    if (artist) {
      title = artist.name;
      subtitle = `${artist.genre} · ${artist.monthlyListeners}`;
      description = artist.bio;
      cover = artist.cover;
      tracks = TRACKS.filter((t) => t.artistId === artist.id);
      artistId = artist.id;
    }
  } else if (view.type === 'mix') {
    const mix = CURATED_MIXES.find((m) => m.id === view.id);
    if (mix) {
      title = mix.title;
      subtitle = mix.subtitle;
      cover = mix.cover;
      colors = mix.colors;
      tracks = mix.trackIds.map(getTrackById);
    }
  } else if (view.type === 'playlist') {
    const pl = playlists.find((p) => p.id === view.id);
    if (pl) {
      playlistId = pl.id;
      title = pl.name;
      subtitle = `Playlist · ${pl.trackIds.length} ${pl.trackIds.length === 1 ? 'song' : 'songs'}`;
      description = pl.description ?? '';
      tracks = pl.trackIds.map(getTrackById);
      cover = tracks[0]?.cover ?? TRACKS[0].cover;
      colors = pl.colors;
    }
  } else if (view.type === 'liked') {
    title = 'Liked Songs';
    subtitle = `${likedIds.length} ${likedIds.length === 1 ? 'song' : 'songs'}`;
    tracks = likedIds.map(getTrackById);
    cover = tracks[0]?.cover ?? TRACKS[0].cover;
  } else if (view.type === 'downloads') {
    const ids = Object.keys(downloadedMap);
    title = 'Offline Downloads';
    subtitle = `${ids.length} cached ${ids.length === 1 ? 'song' : 'songs'}`;
    tracks = ids.map(getTrackById);
    cover = tracks[0]?.cover ?? TRACKS[2].cover;
  } else if (view.type === 'recents') {
    title = 'Recently Played';
    subtitle = `${recentlyPlayed.length} recent tracks`;
    tracks = recentlyPlayed.map(getTrackById);
    cover = tracks[0]?.cover ?? TRACKS[0].cover;
  }

  const totalSec = tracks.reduce((sum, t) => sum + t.duration, 0);
  const trackIds = tracks.map((t) => t.id);
  const allDownloaded = tracks.length > 0 && tracks.every((t) => Boolean(downloadedMap[t.id]));
  const isFollowing = artistId ? followedArtistIds.includes(artistId) : false;

  const handleQueueAll = () => {
    if (trackIds.length === 0) return;
    trackIds.forEach((id) => addToQueue(id));
    showToast(`Queued ${trackIds.length} tracks`);
  };

  const handleDownloadAll = () => {
    tracks.forEach((t) => {
      if (!downloadedMap[t.id]) downloadTrack(t.id);
    });
  };

  return (
    <div className="flex flex-col pb-10">
      {/* Hanging Arched Capsule Header */}
      <div className="relative flex items-start justify-center px-4">
        <button
          type="button"
          onClick={() => setDetailView(null)}
          aria-label="Back"
          className="emboss-sm absolute left-3 top-3 z-20 w-11 h-11 flex items-center justify-center rounded-full text-neutral-900 dark:text-white active:scale-95 transition-transform"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="emboss p-1.5 rounded-b-[999px] rounded-t-xl">
          <div className="relative w-[206px] h-[252px] rounded-b-[999px] rounded-t-lg overflow-hidden bg-neutral-900">
            <CoverImage src={cover} alt={title} colors={colors} className="w-full h-full" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
            <div className="absolute inset-x-4 bottom-7 text-center">
              <h1 className="text-lg font-bold text-white leading-tight truncate">{title}</h1>
              <p className="mt-1 text-xs font-medium text-white/75 truncate">{subtitle}</p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleQueueAll}
          aria-label="Add all to queue"
          className="emboss-sm absolute right-3 top-3 z-20 w-11 h-11 flex items-center justify-center rounded-full text-neutral-900 dark:text-white active:scale-95 transition-transform"
        >
          <ListMusic className="w-5 h-5" />
        </button>
      </div>

      {/* Description & Embossed Action Strip */}
      <div className="mt-5 px-4 flex flex-col items-center text-center gap-3.5">
        {description && (
          <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400 leading-relaxed max-w-xs">
            {description}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            disabled={tracks.length === 0}
            onClick={() => playCollection(trackIds, 0, false)}
            className="theme-gradient theme-glow h-10 px-5 rounded-full text-white text-xs font-bold flex items-center gap-2 disabled:opacity-40 active:scale-95 transition-transform"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Play all</span>
          </button>

          <button
            type="button"
            disabled={tracks.length === 0}
            onClick={() => playCollection(trackIds, 0, true)}
            className="emboss-sm h-10 px-4 rounded-full text-xs font-bold flex items-center gap-1.5 disabled:opacity-40 active:scale-95 transition-transform"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>Shuffle</span>
          </button>

          {view.type === 'artist' && artistId && (
            <button
              type="button"
              onClick={() => toggleFollowArtist(artistId)}
              className={`h-10 px-4 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all ${
                isFollowing ? 'emboss-inset' : 'emboss-sm'
              }`}
              style={isFollowing ? { color: 'var(--theme-1)' } : undefined}
            >
              {isFollowing ? <UserCheck className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
              <span>{isFollowing ? 'Following' : 'Follow'}</span>
            </button>
          )}

          {tracks.length > 0 && (
            <button
              type="button"
              onClick={handleDownloadAll}
              className={`h-10 px-4 rounded-full text-xs font-bold flex items-center gap-1.5 ${
                allDownloaded
                  ? 'emboss-inset text-emerald-600 dark:text-emerald-400'
                  : 'emboss-sm text-neutral-700 dark:text-neutral-300'
              }`}
            >
              {allDownloaded ? <Check className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
              <span>{allDownloaded ? 'Offline' : 'Download'}</span>
            </button>
          )}

          {playlistId && (
            <button
              type="button"
              onClick={() => deletePlaylist(playlistId)}
              className="emboss-sm h-10 px-4 rounded-full text-xs font-bold text-rose-500 flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          )}
        </div>

        <div className="text-[11px] font-semibold text-neutral-400 dark:text-neutral-500 tabular-nums">
          {tracks.length} {tracks.length === 1 ? 'track' : 'tracks'} · {formatDuration(totalSec)}
        </div>
      </div>

      {/* Tracklist */}
      <div className="mt-5 px-4">
        {tracks.length === 0 ? (
          <div className="emboss rounded-3xl py-10 px-5 text-center text-xs font-medium text-neutral-500 dark:text-neutral-400">
            No tracks here yet. Tap + or the heart icon on any song to add it.
          </div>
        ) : (
          <div className="emboss rounded-3xl p-2 flex flex-col gap-1">
            {tracks.map((track, idx) => (
              <TrackRow
                key={`${track.id}-${idx}`}
                track={track}
                index={idx}
                showCover={!isAlbum}
                onPlay={() => playCollection(trackIds, idx, false)}
                onRemove={
                  playlistId ? () => toggleTrackInPlaylist(playlistId, track.id) : undefined
                }
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
