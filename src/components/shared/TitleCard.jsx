import React from 'react';
import { BookmarkCheck, Check, Star, Film, Users } from 'lucide-react';
import { useModal } from '../../context/ModalContext';
import { tmdb, TMDB_IMAGE_SIZES } from '../../lib/tmdb';

export default function TitleCard({ title, onWatched }) {
    const { openModal, handleAddTitle, addingId, user } = useModal();
    const item = title;

    // Determine the best image path to use
    const imagePath = item.poster_path || item.profile_path || item.backdrop_path || item.poster_url;

    return (
        <div
            onClick={(e) => {
                if (e.altKey && user?.email === 'krishdeshmukh19@gmail.com') {
                    const itemName = item.title || item.name;
                    if (itemName) {
                        window.open(`https://moviebox.ph/web/searchResult?keyword=${encodeURIComponent(itemName)}`, '_blank');
                    }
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
            <div className="relative aspect-2/3 rounded-2xl overflow-hidden bg-surface-dark shadow-lg transition-all duration-500 group-hover:-translate-y-2 group-hover:shadow-2xl group-hover:shadow-primary/20">
                {imagePath ? (
                    <img
                        src={tmdb.getImageUrl(imagePath, TMDB_IMAGE_SIZES.POSTER)}
                        alt={item.title || item.name}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                        loading="lazy"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center text-white/10">
                        {item.media_type === 'person' ? <Users className="w-12 h-12" /> : <Film className="w-12 h-12" />}
                    </div>
                )}

                {/* Overlay */}
                <div className="absolute inset-x-0 bottom-0 p-4 bg-linear-to-t from-black via-black/60 to-transparent translate-y-full group-hover:translate-y-0 opacity-0 group-hover:opacity-100 transition-all duration-300">
                    <div className="flex items-center justify-between mb-1">
                        {item.vote_average ? (
                            <div className="flex items-center gap-1 text-amber-500">
                                <Star className="w-3 h-3 fill-amber-500" />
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
                    <h3 className="text-xs font-black text-white leading-tight line-clamp-1 uppercase italic mb-1 truncate">
                        {item.title || item.name}
                    </h3>
                    <p className="text-[10px] text-text-secondary font-bold uppercase tracking-wider truncate">
                        {item.media_type === 'movie' ? 'Movie' : item.media_type === 'tv' ? 'TV' : 'Person'}
                        {(item.release_date || item.first_air_date) ? ` • ${(item.release_date || item.first_air_date).split('-')[0]}` : ''}
                    </p>
                </div>
            </div>
        </div>
    );
}
