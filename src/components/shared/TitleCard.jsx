import React from 'react';
import { BookmarkCheck, Check, Star, Film, Users } from 'lucide-react';
import { useModal } from '../../context/ModalContext';
import { tmdb, TMDB_IMAGE_SIZES } from '../../lib/tmdb';
import { isAuthorized } from '../../lib/constants';

export default function TitleCard({ title, onWatched }) {
    const { openModal, handleAddTitle, addingId, user, openStreamingModal } = useModal();
    const item = title;

    // Determine the best image path to use
    const imagePath = item.poster_path || item.profile_path || item.backdrop_path || item.poster_url;

    return (
        <div
            onClick={(e) => {
                if (e.altKey && isAuthorized(user?.email)) {
                    openStreamingModal(item);
                    return;
                }
                if (item.media_type === 'person') {
                    // If we had a special person modal opening logic, we'd put it here.
                    // For now TitleCard/Modal handle it.
                    openModal(item);
                } else {
                    openModal(item);
                }
            }}
            className="group relative cursor-pointer"
        >
            <div className="relative aspect-2/3 overflow-hidden bg-white/[0.02] border border-white/[0.08] rounded-[1.5rem] transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-[1.02] group-hover:border-white/[0.15]">
                {imagePath ? (
                    <img
                        src={tmdb.getImageUrl(imagePath, TMDB_IMAGE_SIZES.POSTER)}
                        alt={item.title || item.name}
                        className="w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-105"
                        loading="lazy"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center text-white/10">
                        {item.media_type === 'person' ? <Users className="w-12 h-12" strokeWidth={1.5} /> : <Film className="w-12 h-12" strokeWidth={1.5} />}
                    </div>
                )}

                {/* Overlay */}
                <div className="absolute inset-x-0 bottom-0 p-4 bg-black/40 backdrop-blur-xl translate-y-full group-hover:translate-y-0 opacity-0 group-hover:opacity-100 transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] border-t border-white/10 flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                        {item.vote_average ? (
                            <div className="flex items-center gap-1.5 bg-black/40 px-2 py-1 rounded-full">
                                <Star className="w-3 h-3 text-yellow-400 fill-yellow-400" />
                                <span className="text-[10px] font-black text-white">{item.vote_average.toFixed(1)}</span>
                            </div>
                        ) : <div></div>}

                        <div className="flex items-center gap-2">
                            {onWatched && item.media_type !== 'person' && (
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onWatched(item);
                                    }}
                                    className="p-1.5 rounded-lg bg-white/10 text-white/70 hover:bg-green-500 hover:text-white transition-all"
                                    title="Mark as watched"
                                >
                                    <Check className="w-4 h-4" />
                                </button>
                            )}

                            {item.media_type !== 'person' && (
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleAddTitle(item);
                                    }}
                                    className={`p-1.5 rounded-lg transition-all ${addingId === item.id ? 'bg-green-500 text-white scale-110' : 'bg-white/10 text-white/70 hover:bg-primary hover:text-white'}`}
                                >
                                    {addingId === item.id ? <Check className="w-4 h-4" /> : <BookmarkCheck className="w-4 h-4" />}
                                </button>
                            )}
                        </div>
                    </div>
                    <div>
                        <h3 className="text-sm font-black text-white leading-tight line-clamp-1 uppercase tracking-tight mb-0.5">
                            {item.title || item.name}
                        </h3>
                        <p className="text-[9px] text-text-secondary font-black uppercase tracking-[0.2em] truncate opacity-80">
                            {item.media_type === 'movie' ? 'Movie' : item.media_type === 'tv' ? 'TV' : 'Person'}
                            {(item.release_date || item.first_air_date) ? ` • ${(item.release_date || item.first_air_date).split('-')[0]}` : ''}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
