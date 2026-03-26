import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search as SearchIcon, Filter, Film, Tv, Users, Loader2, Star, BookmarkCheck, Check } from 'lucide-react';
import { tmdb, TMDB_IMAGE_SIZES } from '../lib/tmdb';
import { useModal } from '../context/ModalContext';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import PersonDetailsModal from '../components/shared/PersonDetailsModal';
import TitleCard from '../components/shared/TitleCard';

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
        if (!user) return;
        try {
            // Check if title exists in our 'titles' table
            const { data: titleData, error: titleError } = await supabase
                .from('titles')
                .select('id')
                .eq('tmdb_id', movie.id)
                .single();

            let internalId;
            if (titleData) {
                internalId = titleData.id;
            } else {
                // Upsert it
                const { data: newTitle, error: upsertError } = await supabase
                    .from('titles')
                    .upsert({
                        tmdb_id: movie.id,
                        title: movie.title || movie.name,
                        year: movie.release_date ? parseInt(movie.release_date.split('-')[0]) : (movie.first_air_date ? parseInt(movie.first_air_date.split('-')[0]) : null),
                        poster_url: movie.poster_path ? `https://image.tmdb.org/t/p/w500${movie.poster_path}` : null,
                        type: movie.media_type || (movie.title ? 'movie' : 'tv')
                    }, { onConflict: 'tmdb_id' })
                    .select('id')
                    .single();
                if (upsertError) throw upsertError;
                internalId = newTitle.id;
            }

            const { error } = await supabase
                .from('user_titles')
                .upsert({
                    user_id: user.id,
                    title_id: internalId,
                    status: 'watched'
                }, { onConflict: 'user_id,title_id' });

            if (error) throw error;
        } catch (err) {
            console.error('Failed to mark as watched:', err);
        }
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
                        <option value="popularity" className="bg-surface-dark text-white">Popularity</option>
                        <option value="rating" className="bg-surface-dark text-white">Top Rated</option>
                        <option value="newest" className="bg-surface-dark text-white">Newest First</option>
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
                        <TitleCard
                            key={item.id}
                            title={item}
                            onWatched={handleMarkAsWatched}
                        />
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
