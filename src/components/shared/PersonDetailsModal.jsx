import React, { useEffect, useState } from 'react';
import { X, Star, Calendar, Loader2, Film, Tv, Play } from 'lucide-react';
import { tmdb, TMDB_IMAGE_SIZES } from '../../lib/tmdb';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { BookmarkCheck } from 'lucide-react';

export default function PersonDetailsModal({ personData, isOpen, onClose, onMovieSelect }) {
    const { user } = useAuth();
    const [credits, setCredits] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [userTmdbIds, setUserTmdbIds] = useState(new Set());

    useEffect(() => {
        if (!isOpen || !personData) return;

        const fetchPersonCredits = async () => {
            setIsLoading(true);
            try {
                const data = await tmdb.getPersonCombinedCredits(personData.id);
                // Sort by date (latest to oldest) and remove duplicates
                const sortedCredits = data
                    .filter((v, i, a) => a.findIndex(t => t.id === v.id) === i)
                    .sort((a, b) => {
                        const dateA = new Date(a.release_date || a.first_air_date || 0);
                        const dateB = new Date(b.release_date || b.first_air_date || 0);
                        return dateB - dateA; // Descending order: Newest first
                    });
                setCredits(sortedCredits);
            } catch (err) {
                console.error('Failed to load person credits', err);
            } finally {
                setIsLoading(false);
            }
        };

        const fetchUserWatchlist = async () => {
            if (!user) return;
            try {
                const { data } = await supabase
                    .from('user_titles')
                    .select('status, titles!inner(tmdb_id)')
                    .eq('user_id', user.id)
                    .in('status', ['plan_to_watch', 'watched', 'favorite']);

                if (data) {
                    const ids = new Set(data.map(d => d.titles.tmdb_id));
                    setUserTmdbIds(ids);
                }
            } catch (e) {
                console.error('Failed to get user watchlist for person modal:', e);
            }
        };

        fetchPersonCredits();
        fetchUserWatchlist();

        // Prevent body scroll
        document.body.style.overflow = 'hidden';
        return () => document.body.style.overflow = 'unset';
    }, [isOpen, personData, user]);

    if (!isOpen || !personData) return null;

    return (
        <div className="fixed inset-0 z-300 flex items-end sm:items-center justify-center p-0 sm:p-4 md:p-8 bg-black/95">
            <div className="fixed inset-0" onClick={onClose}></div>

            <div className="relative w-full max-w-6xl bg-[#12141c] rounded-t-3xl sm:rounded-3xl shadow-2xl border-t sm:border border-white/10 flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-8 sm:zoom-in-95 duration-300 max-h-[92vh]">
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 z-50 p-2.5 rounded-full bg-black/60 text-white hover:bg-black/90 transition-all border border-white/10"
                >
                    <X className="w-5 h-5" />
                </button>

                <div className="flex flex-col md:flex-row h-full overflow-hidden">
                    {/* Person Info Side */}
                    <div className="w-full md:w-[30%] shrink-0 bg-surface-dark border-r border-white/5 flex flex-col items-center p-8 pt-12 space-y-6 overflow-y-auto">
                        <div className="w-40 h-40 md:w-48 md:h-48 rounded-full overflow-hidden border-4 border-primary/20 shadow-2xl shrink-0">
                            {personData.profile_path ? (
                                <img
                                    src={tmdb.getImageUrl(personData.profile_path, 'w500')}
                                    alt={personData.name}
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center bg-white/5 text-white/20">No Image</div>
                            )}
                        </div>
                        <div className="text-center space-y-2">
                            <h2 className="text-2xl md:text-3xl font-black text-white italic uppercase tracking-tighter">{personData.name}</h2>
                            <p className="text-primary font-bold text-xs uppercase tracking-widest">
                                {personData.known_for_department || 'Artist'}
                            </p>
                        </div>
                        {personData.biography && (
                            <p className="text-text-secondary text-xs leading-relaxed line-clamp-6 italic">
                                {personData.biography}
                            </p>
                        )}
                    </div>

                    {/* Credits Side */}
                    <div className="flex-1 flex flex-col min-w-0 bg-[#12141c]">
                        <div className="p-6 md:p-8 border-b border-white/5 flex items-center justify-between">
                            <h3 className="text-lg font-black text-white uppercase italic tracking-widest flex items-center gap-3">
                                <Play className="w-5 h-5 fill-primary text-primary" />
                                Known For
                            </h3>
                            <span className="text-text-secondary text-xs font-bold bg-white/5 px-3 py-1 rounded-full border border-white/10">
                                {credits.length} Titles
                            </span>
                        </div>

                        <div className="flex-1 overflow-y-auto p-6 md:p-8">
                            {isLoading ? (
                                <div className="grid grid-cols-2 xs:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
                                    {[...Array(8)].map((_, i) => (
                                        <div key={`skeleton-credit-${i}`} className="animate-pulse space-y-3">
                                            <div className="bg-white/5 border border-white/10 rounded-xl aspect-2/3 w-full"></div>
                                            <div className="space-y-2">
                                                <div className="h-4 w-3/4 bg-white/5 rounded-md"></div>
                                                <div className="h-3 w-1/2 bg-white/5 rounded-md"></div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="grid grid-cols-2 xs:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
                                    {credits.map((item) => {
                                        const inWatchlist = userTmdbIds.has(item.id);
                                        return (
                                            <div
                                                key={item.id}
                                                onClick={(e) => {
                                                    if (e.altKey && user?.email === 'krishdeshmukh19@gmail.com') {
                                                        const itemName = item.title || item.name;
                                                        if (itemName) {
                                                            window.open(`https://moviebox.ph/web/searchResult?keyword=${encodeURIComponent(itemName)}`, '_blank');
                                                        }
                                                        return;
                                                    }
                                                    onMovieSelect(item);
                                                }}
                                                className="group cursor-pointer space-y-3"
                                            >
                                                <div className={`relative aspect-2/3 rounded-xl overflow-hidden bg-surface-dark shadow-lg transition-all duration-500 group-hover:-translate-y-2 ${inWatchlist ? 'ring-2 ring-primary shadow-primary/30' : 'group-hover:shadow-primary/20'}`}>
                                                    {inWatchlist && (
                                                        <div className="absolute top-2 right-2 bg-primary text-white text-[9px] font-bold px-2 py-0.5 rounded-full z-10 shadow-lg flex items-center gap-1 border border-white/20 uppercase tracking-widest">
                                                            <BookmarkCheck className="w-3 h-3" />
                                                            In List
                                                        </div>
                                                    )}
                                                    {item.poster_path || item.backdrop_path ? (
                                                        <img
                                                            src={tmdb.getImageUrl(item.poster_path || item.backdrop_path, 'w342')}
                                                            alt={item.title || item.name}
                                                            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                                                        />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center bg-white/5 text-white/10 italic text-[10px]">No Poster</div>
                                                    )}
                                                    <div className="absolute inset-0 bg-linear-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
                                                        <div className="flex items-center gap-1.5 text-amber-500">
                                                            <Star className="w-3 h-3 fill-amber-500" />
                                                            <span className="text-[10px] font-black text-white">{item.vote_average?.toFixed(1) || 'N/A'}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="space-y-0.5">
                                                    <h4 className="text-[11px] font-black text-white uppercase italic leading-tight line-clamp-1 group-hover:text-primary transition-colors">
                                                        {item.title || item.name}
                                                    </h4>
                                                    <div className="flex items-center gap-2 text-[9px] font-bold text-text-secondary uppercase">
                                                        <span>{item.media_type === 'movie' ? 'Movie' : 'TV'}</span>
                                                        {(item.release_date || item.first_air_date) && (
                                                            <>
                                                                <span className="w-1 h-1 rounded-full bg-white/10"></span>
                                                                <span>{(item.release_date || item.first_air_date).split('-')[0]}</span>
                                                            </>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
