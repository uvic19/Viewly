import React, { useState, useEffect, useRef } from 'react';
import { Search, Loader2, Plus, Check, Film, Sparkles } from 'lucide-react';
import { tmdb } from '../../lib/tmdb';
import { useModal } from '../../context/ModalContext';
import { useNavigate } from 'react-router-dom';

export default function SearchBar({ onSelect }) {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isFuzzy, setIsFuzzy] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const { openModal, handleAddTitle, addingId, user } = useModal();
    const searchRef = useRef(null);
    const debounceTimeout = useRef(null);
    const navigate = useNavigate();

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (searchRef.current && !searchRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const performSearch = async (searchQuery) => {
        if (!searchQuery.trim()) {
            setResults([]);
            setIsOpen(false);
            return;
        }

        setIsLoading(true);
        setIsOpen(true);
        try {
            const data = await tmdb.searchTitles(searchQuery);
            setResults(data.results.slice(0, 5)); // Limit to top 5 results
            setIsFuzzy(data.isFuzzy);
        } catch (error) {
            console.error('Search error:', error);
            setResults([]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSearchSubmit = (e) => {
        if (e.key === 'Enter' && query.trim()) {
            navigate(`/search?q=${encodeURIComponent(query.trim())}`);
            setIsOpen(false);
        }
    };

    const handleInput = (e) => {
        const value = e.target.value;
        setQuery(value);

        if (debounceTimeout.current) {
            clearTimeout(debounceTimeout.current);
        }

        debounceTimeout.current = setTimeout(() => {
            performSearch(value);
        }, 500); // 500ms debounce
    };

    return (
        <div className="relative flex-1 w-full" ref={searchRef}>
            <div className="relative group w-full">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-white/50 w-5 h-5 group-focus-within:text-primary transition-colors" />
                <input
                    value={query}
                    onChange={handleInput}
                    onKeyDown={handleSearchSubmit}
                    onFocus={() => { if (query) setIsOpen(true) }}
                    className="w-full rounded-full bg-white/5 border border-white/5 py-2 pl-10 pr-10 text-sm text-white placeholder-white/50 focus:border-primary/50 focus:bg-white/10 focus:outline-none focus:ring-1 focus:ring-primary/50 transition-all cursor-text shadow-inner"
                    placeholder="Search movies, shows, or people..."
                    type="text"
                />
            </div>

            {/* Dropdown Results */}
            {isOpen && (
                <div className="absolute top-full left-0 right-0 sm:left-auto sm:right-0 sm:w-96 lg:w-[130%] mt-2 bg-surface-dark/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-200">
                    {isLoading ? (
                        <div className="py-2">
                            {[...Array(4)].map((_, i) => (
                                <div key={`skeleton-${i}`} className="flex items-center gap-4 p-3 border-b border-white/5 last:border-0 animate-pulse">
                                    <div className="w-12 h-16 shrink-0 rounded-lg bg-white/5"></div>
                                    <div className="flex-1 space-y-2">
                                        <div className="h-4 w-3/4 bg-white/10 rounded-md"></div>
                                        <div className="h-3 w-1/3 bg-white/5 rounded-md"></div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : results.length > 0 ? (
                        <div className="py-2">
                            {isFuzzy && (
                                <div className="px-4 py-2 text-[10px] font-black uppercase tracking-widest text-primary/70 bg-primary/5 flex items-center gap-2">
                                    <Sparkles className="w-3 h-3" />
                                    <span>Did you mean?</span>
                                </div>
                            )}
                            {results.map((item) => (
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
                                        // Ensure media_type is explicitly preserved or set
                                        openModal({ ...item, media_type: item.media_type || (item.profile_path ? 'person' : (item.title ? 'movie' : 'tv')) });
                                        setIsOpen(false);
                                        setQuery('');
                                        if (onSelect) onSelect();
                                    }}
                                    className="flex items-center gap-4 p-3 hover:bg-white/5 transition-colors cursor-pointer group"
                                >
                                    <div className="w-12 h-16 shrink-0 rounded-lg overflow-hidden bg-white/5">
                                        {item.poster_path || item.profile_path ? (
                                            <img
                                                src={tmdb.getImageUrl(item.poster_path || item.profile_path, 'w92')}
                                                alt={item.title || item.name}
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-white/20">
                                                <Film className="w-6 h-6" />
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h4 className="text-sm font-bold text-white truncate group-hover:text-primary transition-colors">
                                            {item.title || item.name}
                                        </h4>
                                        <div className="flex items-center gap-2 text-xs font-medium text-text-secondary mt-1">
                                            <span className="uppercase tracking-wider text-[10px] bg-white/10 px-1.5 rounded text-white/70">
                                                {item.media_type}
                                            </span>
                                            {item.release_date || item.first_air_date ? (
                                                <span>{(item.release_date || item.first_air_date).split('-')[0]}</span>
                                            ) : null}
                                        </div>
                                    </div>
                                </div>
                            ))}
                            <button
                                onClick={() => {
                                    navigate(`/search?q=${encodeURIComponent(query.trim())}`);
                                    setIsOpen(false);
                                }}
                                className="w-full p-3 text-center text-sm font-bold text-primary hover:bg-white/5 transition-colors border-t border-white/5"
                            >
                                View all results
                            </button>
                        </div>
                    ) : query && !isLoading ? (
                        <div className="p-4 text-center text-sm text-text-secondary">
                            No results found for "{query}"
                        </div>
                    ) : null}
                </div>
            )}
        </div>
    );
}
