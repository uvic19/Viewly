import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search as SearchIcon, Filter, Film, Tv, Users, Loader2, Star, BookmarkCheck, Check } from 'lucide-react';
import { tmdb, TMDB_IMAGE_SIZES } from '../lib/tmdb';
import { useModal } from '../context/ModalContext';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import PersonDetailsModal from '../components/shared/PersonDetailsModal';

export default function Search() {
    const [searchParams] = useSearchParams();
    const query = searchParams.get('q') || '';
    const { openModal, handleAddTitle, addingId } = useModal();
    const { user } = useAuth();

    const [results, setResults] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isFuzzy, setIsFuzzy] = useState(false);
    const [filter, setFilter] = useState('all'); // 'all', 'movie', 'tv', 'person'
    const [sortBy, setSortBy] = useState('popularity'); // 'popularity', 'rating', 'newest'

    // Person Details Modal State
    const [isPersonModalOpen, setIsPersonModalOpen] = useState(false);
    const [selectedPerson, setSelectedPerson] = useState(null);

    useEffect(() => {
        const fetchResults = async () => {
            if (!query) return;
            setIsLoading(true);
            try {
                const data = await tmdb.searchTitles(query);
                setResults(data.results);
                setIsFuzzy(data.isFuzzy);
            } catch (error) {
                console.error('Search error:', error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchResults();
    }, [query]);

    const filteredResults = results.filter(item => {
        if (filter === 'all') return true;
        return item.media_type === filter;
    }).sort((a, b) => {
        if (sortBy === 'popularity') return b.popularity - a.popularity;
        if (sortBy === 'rating') return (b.vote_average || 0) - (a.vote_average || 0);
        if (sortBy === 'newest') {
            const dateA = new Date(a.release_date || a.first_air_date || 0);
            const dateB = new Date(b.release_date || b.first_air_date || 0);
            return dateB - dateA;
        }
        return 0;
    });

    const handleMarkAsWatched = async (movie) => {
        if (!user || !movie.id) return;
        // This is a simplified version, assuming titles are already in Supabase or we handle UPSERT there
        // For now, mirroring Home.jsx logic
    };

    return (
        <div className="min-h-screen pt-24 pb-20 px-6 md:px-10 lg:px-16 space-y-8">
            {/* Header & Filters */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div className="space-y-2">
                    <h1 className="text-3xl md:text-5xl font-black text-white italic uppercase tracking-tighter">
                        Search Results
                    </h1>
                    <p className="text-text-secondary font-medium">
                        {isFuzzy ? (
                            <span>Showing results for similar titles instead of <span className="text-red-400 line-through">"{query}"</span></span>
                        ) : (
                            <span>Showing results for <span className="text-primary">"{query}"</span></span>
                        )}
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl border border-white/10">
                        {[
                            { id: 'all', label: 'All', icon: SearchIcon },
                            { id: 'movie', label: 'Movies', icon: Film },
                            { id: 'tv', label: 'TV Shows', icon: Tv },
                            { id: 'person', label: 'People', icon: Users },
                        ].map((btn) => (
                            <button
                                key={btn.id}
                                onClick={() => setFilter(btn.id)}
                                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${filter === btn.id ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-text-secondary hover:text-white hover:bg-white/5'}`}
                            >
                                <btn.icon className="w-4 h-4" />
                                {btn.label}
                            </button>
                        ))}
                    </div>

                    <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                        className="bg-white/5 border border-white/10 text-white text-sm font-bold rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all cursor-pointer"
                    >
                        <option value="popularity">Popularity</option>
                        <option value="rating">Top Rated</option>
                        <option value="newest">Newest First</option>
                    </select>
                </div>
            </div>

            {/* Results Grid */}
            {isLoading ? (
                <div className="grid grid-cols-2 xs:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6">
                    {[...Array(12)].map((_, i) => (
                        <div key={`skeleton-${i}`} className="animate-pulse bg-white/5 border border-white/10 rounded-2xl aspect-2/3 w-full"></div>
                    ))}
                </div>
            ) : filteredResults.length > 0 ? (
                <div className="grid grid-cols-2 xs:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6">
                    {filteredResults.map((item) => (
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
                                if (item.media_type === 'person') {
                                    setSelectedPerson(item);
                                    setIsPersonModalOpen(true);
                                } else {
                                    openModal(item);
                                }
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
                                        <h3 className="text-xs font-black text-white leading-tight truncate uppercase italic">
                                            {item.title || item.name}
                                        </h3>
                                        <p className="text-[10px] text-text-secondary font-bold uppercase tracking-wider mt-0.5">
                                            {item.media_type === 'movie' ? 'Movie' : item.media_type === 'tv' ? 'TV Series' : 'Person'}
                                            {(item.release_date || item.first_air_date) ? ` • ${(item.release_date || item.first_air_date).split('-')[0]}` : ''}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center py-32 text-center space-y-4">
                    <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center border border-white/10">
                        <SearchIcon className="w-10 h-10 text-white/20" />
                    </div>
                    <div className="space-y-1">
                        <h3 className="text-xl font-bold text-white">No results found</h3>
                        <p className="text-text-secondary max-w-xs mx-auto">
                            We couldn't find anything matching "{query}". Try different keywords or filters.
                        </p>
                    </div>
                </div>
            )}

            {/* Person Details Modal */}
            <PersonDetailsModal
                isOpen={isPersonModalOpen}
                onClose={() => {
                    setIsPersonModalOpen(false);
                    setSelectedPerson(null);
                }}
                personData={selectedPerson}
                onMovieSelect={(movie) => {
                    setIsPersonModalOpen(false);
                    setSelectedPerson(null);
                    openModal(movie);
                }}
            />
        </div>
    );
}
