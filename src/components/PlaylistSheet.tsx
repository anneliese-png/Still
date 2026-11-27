import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ListMusic, Plus, X } from 'lucide-react';
import { useMusic } from '../context/MusicContext';

export const PlaylistSheet: React.FC = () => {
  const {
    playlistSheetTrackId,
    openPlaylistSheet,
    playlists,
    createPlaylist,
    toggleTrackInPlaylist,
    toastMessage,
  } = useMusic();

  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');

  const isOpen = playlistSheetTrackId !== null;
  const isNewOnly = playlistSheetTrackId === '__new__';

  useEffect(() => {
    setCreating(isNewOnly);
    setName('');
  }, [playlistSheetTrackId, isNewOnly]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const targetTrack = isNewOnly ? undefined : playlistSheetTrackId ?? undefined;
    createPlaylist(name, targetTrack);
    openPlaylistSheet(null);
  };

  return (
    <>
      {/* Global Embossed Toast */}
      <div
        role="status"
        aria-live="polite"
        className={`emboss-pill fixed top-4 left-1/2 -translate-x-1/2 z-[120] px-4 py-2.5 rounded-full text-xs font-bold flex items-center gap-2 transition-all duration-300 pointer-events-none ${
          toastMessage ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4'
        }`}
      >
        <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
        <span>{toastMessage}</span>
      </div>

      {/* Add to Playlist / New Playlist Bottom Sheet */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[110] bg-black/40 backdrop-blur-xs flex items-end justify-center"
            onClick={() => openPlaylistSheet(null)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={creating ? 'New playlist' : 'Add to playlist'}
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="emboss w-full max-w-[430px] rounded-t-[32px] p-5 pb-safe shadow-2xl"
            >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold">
                {creating ? 'New playlist' : 'Add to playlist'}
              </h3>
              <button
                type="button"
                onClick={() => openPlaylistSheet(null)}
                aria-label="Close"
                className="emboss-sm w-9 h-9 flex items-center justify-center rounded-full"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {creating ? (
              <form onSubmit={handleCreate} className="flex flex-col gap-3">
                <input
                  type="text"
                  autoFocus
                  maxLength={40}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Playlist name"
                  className="emboss-inset w-full h-12 px-4 rounded-2xl text-sm font-semibold focus:outline-none"
                />
                <div className="flex gap-2.5 mt-1">
                  <button
                    type="button"
                    onClick={() => (isNewOnly ? openPlaylistSheet(null) : setCreating(false))}
                    className="emboss-sm flex-1 h-11 rounded-full text-xs font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="theme-gradient theme-glow flex-1 h-11 rounded-full text-white text-xs font-bold"
                  >
                    Create
                  </button>
                </div>
              </form>
            ) : (
              <div className="flex flex-col gap-3">
                <div className="max-h-64 overflow-y-auto flex flex-col gap-1.5">
                  {playlists.length === 0 ? (
                    <div className="py-8 text-center text-xs font-medium text-neutral-500">
                      No playlists yet.
                    </div>
                  ) : (
                    playlists.map((pl) => {
                      const hasTrack = playlistSheetTrackId
                        ? pl.trackIds.includes(playlistSheetTrackId)
                        : false;
                      return (
                        <button
                          key={pl.id}
                          type="button"
                          onClick={() =>
                            playlistSheetTrackId &&
                            toggleTrackInPlaylist(pl.id, playlistSheetTrackId)
                          }
                          className={`flex items-center gap-3 p-2.5 rounded-2xl text-left transition-all ${
                            hasTrack ? 'emboss-inset' : 'hover:bg-white/40 dark:hover:bg-white/[0.04]'
                          }`}
                        >
                          <div
                            className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
                            style={{
                              background: `linear-gradient(135deg, ${pl.colors[0]}, ${pl.colors[1]})`,
                            }}
                          >
                            <ListMusic className="w-4 h-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-bold truncate">{pl.name}</div>
                            <div className="text-xs font-medium text-neutral-500">
                              {pl.trackIds.length} {pl.trackIds.length === 1 ? 'song' : 'songs'}
                            </div>
                          </div>
                          {hasTrack && <Check className="w-4 h-4 text-emerald-500 shrink-0" />}
                        </button>
                      );
                    })
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setCreating(true)}
                  className="theme-gradient theme-glow w-full h-11 rounded-full text-white text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create new playlist</span>
                </button>
              </div>
            )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
