import React from 'react';
import { BookmarkCheck, Check, Star, Film, Users } from 'lucide-react';
import { useModal } from '../../context/ModalContext';
import { tmdb, TMDB_IMAGE_SIZES } from '../../lib/tmdb';

export default function TitleCard({ title }) {
    const { openModal, handleAddTitle, addingId, user } = useModal();
    const item = title;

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
                openModal(item);
            }}
            className="group relative cursor-pointer"
        >
            <div className="relative aspect-2/3 rounded-2xl overflow-hidden bg-surface-dark shadow-lg transition-all duration-500 group-hover:-translate-y-2 group-hover:shadow-2xl group-hover:shadow-primary/20">
                {item.poster_path || item.profile_path ? (
                    <img
                        src={tmdb.getImageUrl(item.poster_path || item.profile_path, TMDB_IMAGE_SIZES.POSTER)}
                        alt={item.title || item.name}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center text-white/10">
                        {item.media_type === 'person' ? <Users className="w-12 h-12" /> : <Film className="w-12 h-12" />}
                    </div>
                )}

                {/* Overlay */}
                <div className="absolute inset-0 bg-linear-to-t from-black via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <div className="absolute inset-x-0 bottom-0 p-4">
                        <div className="flex items-center justify-between mb-1">
                            {item.vote_average ? (
                                <div className="flex items-center gap-1 text-amber-500">
                                    <Star className="w-3 h-3 fill-amber-500" />
                                    <span className="text-[10px] font-black text-white">{item.vote_average.toFixed(1)}</span>
                                </div>
                            ) : <div></div>}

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
                        <h3 className="text-xs font-black text-white leading-tight line-clamp-2 uppercase italic mb-1">
                            {item.title || item.name}
                        </h3>
                        <p className="text-[10px] text-text-secondary font-bold uppercase tracking-wider">
                            {item.media_type === 'movie' ? 'Movie' : item.media_type === 'tv' ? 'TV' : 'Person'}
                            {(item.release_date || item.first_air_date) ? ` • ${(item.release_date || item.first_air_date).split('-')[0]}` : ''}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
