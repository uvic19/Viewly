import React, { useState, useEffect, useRef } from 'react';
import { tmdb } from '../lib/tmdb';
import TitleCard from '../components/shared/TitleCard';
import { Filter, SlidersHorizontal, PlayCircle, Loader2, Search, ChevronDown, ChevronRight } from 'lucide-react';

const GENRES = {
    All: '',
    Action: '28',
    Adventure: '12',
    Animation: '16',
    Comedy: '35',
    Crime: '80',
    Documentary: '99',
    Drama: '18',
    Family: '10751',
    Fantasy: '14',
    History: '36',
    Horror: '27',
    Music: '10402',
    Mystery: '9648',
    Romance: '10749',
    'Sci-Fi': '878',
    Thriller: '53',
    War: '10752',
    Western: '37'
};

const COUNTRIES = {
    All: '',
    'United States': 'US',
    'United Kingdom': 'GB',
    India: 'IN',
    Korea: 'KR',
    Japan: 'JP',
    Mexico: 'MX',
    Morocco: 'MA',
    Bangladesh: 'BD',
    China: 'CN',
    Egypt: 'EG',
    France: 'FR',
    Germany: 'DE',
    Indonesia: 'ID',
    Iraq: 'IQ',
    Italy: 'IT',
    'Ivory Coast': 'CI',
    Kenya: 'KE',
    Lebanon: 'LB',
    Nigeria: 'NG',
    Pakistan: 'PK',
    Philippines: 'PH',
    Russia: 'RU',
    'Saudi Arabia': 'SA',
    'South Africa': 'ZA',
    Spain: 'ES',
    Syria: 'SY',
    Thailand: 'TH',
    Malaysia: 'MY',
    Turkey: 'TR'
};

const YEARS = {
    All: '',
    '2026': '2026',
    '2025': '2025',
    '2024': '2024',
    '2023': '2023',
    '2022': '2022',
    '2021': '2021',
    '2020': '2020',
    '2010s': '2010',
    '2000s': '2000',
    '1990s': '1990',
    '1980s': '1980'
};

const LANGUAGES = {
    All: '',
    English: 'en',
    French: 'fr',
    Hindi: 'hi',
    Bengali: 'bn',
    Urdu: 'ur',
    Punjabi: 'pa',
    Tamil: 'ta',
    Telugu: 'te',
    Tagalog: 'tl',
    Indonesian: 'id',
    Russian: 'ru',
    Kurdish: 'ku',
    Malayalam: 'ml',
    Kannada: 'kn',
    Arabic: 'ar'
};

const SORT_BY = {
    Hottest: 'popularity.desc',
    Latest: 'primary_release_date.desc',
    Rating: 'vote_average.desc',
    Revenue: 'revenue.desc'
};

export default function Explore() {
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);

    const [activeTab, setActiveTab] = useState('movie'); // 'movie' or 'tv'
    const [filters, setFilters] = useState({
        genre: '',
        country: '',
        yearStart: '',
        yearEnd: '',
        language: '',
        sortBy: 'popularity.desc'
    });

    const [collapsedFilters, setCollapsedFilters] = useState({
        genre: false,
        country: false,
        yearRange: false,
        language: false,
    });

    const toggleFilterCollapse = (key) => setCollapsedFilters(prev => ({ ...prev, [key]: !prev[key] }));

    const fetchResults = async (pageNum = 1, shouldAppend = false) => {
        setLoading(true);
        try {
            const params = {
                page: pageNum,
                sort_by: filters.sortBy === 'primary_release_date.desc' && activeTab === 'tv'
                    ? 'first_air_date.desc'
                    : filters.sortBy,
            };

            if (filters.genre) params.with_genres = filters.genre;
            if (filters.country) {
                // TV Shows often use `with_origin_country`
                params.with_origin_country = filters.country;
            }
            if (filters.language) {
                // `with_original_language` works but is strict
                params.with_original_language = filters.language;
            }

            const today = new Date().toISOString().split('T')[0];

            if (filters.yearStart || filters.yearEnd) {
                if (activeTab === 'movie') {
                    if (filters.yearStart) params['primary_release_date.gte'] = `${filters.yearStart}-01-01`;
                    if (filters.yearEnd) params['primary_release_date.lte'] = `${filters.yearEnd}-12-31`;
                } else {
                    if (filters.yearStart) params['first_air_date.gte'] = `${filters.yearStart}-01-01`;
                    if (filters.yearEnd) params['first_air_date.lte'] = `${filters.yearEnd}-12-31`;
                }
            } else {
                // By default, exclude unreleased content
                if (activeTab === 'movie') {
                    params['primary_release_date.lte'] = today;
                } else {
                    params['first_air_date.lte'] = today;
                }
            }

            // Important: Add a small vote count if sorting by rating to avoid completely obscure single-vote titles
            // Lowered for TMDB's TV Shows which often have fewer votes than movies
            if (filters.sortBy === 'vote_average.desc') {
                params['vote_count.gte'] = activeTab === 'tv' ? 20 : 100;
            }

            const res = await tmdb.discover(activeTab, params);

            const mappedResults = res.results.map(item => ({ ...item, media_type: activeTab }));

            if (shouldAppend) {
                setResults(prev => [...prev, ...mappedResults]);
            } else {
                setResults(mappedResults);
            }

            setHasMore(pageNum < res.total_pages && pageNum < 500); // TMDB limits page to 500
        } catch (error) {
            console.error('Fetch error:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        setPage(1);
        fetchResults(1, false);
    }, [filters, activeTab]);

    const loadMore = () => {
        if (!loading && hasMore) {
            const nextPage = page + 1;
            setPage(nextPage);
            fetchResults(nextPage, true);
        }
    };

    return (
        <div className="flex flex-col md:flex-row min-h-screen pt-28 pb-20 md:pt-32 fade-in px-4 lg:px-8 max-w-[1600px] mx-auto gap-8">
            {/* Sidebar Filters */}
            <aside className="w-full md:w-72 shrink-0 md:sticky md:top-24 h-max">
                <div className="bg-surface-dark border border-white/5 rounded-2xl p-6 shadow-xl backdrop-blur-md">
                    <div className="flex items-center gap-3 mb-6">
                        <SlidersHorizontal className="w-6 h-6 text-primary" />
                        <h2 className="text-xl font-bold">Discover</h2>
                    </div>

                    {/* Type Toggle */}
                    <div className="flex bg-white/5 rounded-lg p-1 mb-8">
                        <button
                            onClick={() => setActiveTab('movie')}
                            className={`flex-1 py-1.5 text-sm font-semibold rounded-md transition-all ${activeTab === 'movie' ? 'bg-primary text-black shadow-md' : 'text-text-secondary hover:text-white'}`}
                        >
                            Movies
                        </button>
                        <button
                            onClick={() => setActiveTab('tv')}
                            className={`flex-1 py-1.5 text-sm font-semibold rounded-md transition-all ${activeTab === 'tv' ? 'bg-primary text-black shadow-md' : 'text-text-secondary hover:text-white'}`}
                        >
                            TV Shows
                        </button>
                    </div>

                    <div className="space-y-6">
                        {/* Sort By */}
                        <div>
                            <h3 className="text-sm font-bold text-white/70 uppercase tracking-wider mb-3">Sort By</h3>
                            <div className="flex flex-wrap gap-2">
                                {Object.entries(SORT_BY).map(([key, val]) => (
                                    <button
                                        key={key}
                                        onClick={() => setFilters(prev => ({ ...prev, sortBy: val }))}
                                        className={`px-3 py-1.5 text-xs font-bold rounded-full transition-all border ${filters.sortBy === val ? 'bg-primary border-primary text-black shadow-[0_0_15px_rgba(255,255,255,0.15)]' : 'bg-white/5 border-white/10 text-text-secondary hover:bg-white/10 hover:text-white'}`}
                                    >
                                        {key}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Filter Sections Component */}
                        <FilterSection
                            title="Genre"
                            options={GENRES}
                            active={filters.genre}
                            isCollapsed={collapsedFilters.genre}
                            onToggleCollapse={() => toggleFilterCollapse('genre')}
                            onSelect={(val) => setFilters(prev => ({ ...prev, genre: val }))}
                        />

                        <FilterSection
                            title="Country"
                            options={COUNTRIES}
                            active={filters.country}
                            isCollapsed={collapsedFilters.country}
                            onToggleCollapse={() => toggleFilterCollapse('country')}
                            onSelect={(val) => setFilters(prev => ({ ...prev, country: val }))}
                        />

                        <div className="pt-4 border-t border-white/5">
                            <button
                                className="flex items-center justify-between w-full text-left focus:outline-hidden group"
                                onClick={() => toggleFilterCollapse('yearRange')}
                            >
                                <h3 className="text-sm font-bold text-white/70 uppercase tracking-wider group-hover:text-white transition-colors">
                                    Release Year {(filters.yearStart || filters.yearEnd) && <span className="ml-1 px-1.5 py-0.5 bg-primary/20 text-primary text-[10px] rounded-full">1</span>}
                                </h3>
                                <ChevronRight className={`w-4 h-4 text-text-secondary transition-transform duration-300 ${collapsedFilters.yearRange ? '' : 'rotate-90'}`} />
                            </button>

                            <div className={`grid transition-all duration-300 ease-in-out ${collapsedFilters.yearRange ? 'grid-rows-[0fr] opacity-0 mt-0' : 'grid-rows-[1fr] opacity-100 mt-3'}`}>
                                <div className="overflow-hidden">
                                    <div className="flex items-center gap-2">
                                        <input
                                            type="number"
                                            placeholder="From"
                                            min="1900"
                                            max="2030"
                                            className="w-full bg-background border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white placeholder-white/30 focus:outline-hidden focus:border-primary/50 transition-colors"
                                            value={filters.yearStart}
                                            onChange={(e) => setFilters(prev => ({ ...prev, yearStart: e.target.value }))}
                                        />
                                        <span className="text-text-secondary font-medium">-</span>
                                        <input
                                            type="number"
                                            placeholder="To"
                                            min="1900"
                                            max="2030"
                                            className="w-full bg-background border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white placeholder-white/30 focus:outline-hidden focus:border-primary/50 transition-colors"
                                            value={filters.yearEnd}
                                            onChange={(e) => setFilters(prev => ({ ...prev, yearEnd: e.target.value }))}
                                        />
                                    </div>
                                    <div className="flex gap-2 mt-2">
                                        <button
                                            onClick={() => setFilters(prev => ({ ...prev, yearStart: '', yearEnd: '' }))}
                                            className="text-[10px] uppercase font-bold text-text-secondary hover:text-white transition-colors"
                                            title="Clear Year Filter"
                                        >
                                            Clear
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <FilterSection
                            title="Language"
                            options={LANGUAGES}
                            active={filters.language}
                            isCollapsed={collapsedFilters.language}
                            onToggleCollapse={() => toggleFilterCollapse('language')}
                            onSelect={(val) => setFilters(prev => ({ ...prev, language: val }))}
                        />

                    </div>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-8">
                    <h1 className="text-2xl md:text-3xl font-bold">
                        Explore <span className="text-primary">{activeTab === 'movie' ? 'Movies' : 'TV Shows'}</span>
                    </h1>
                </div>

                {results.length === 0 && !loading ? (
                    <div className="flex flex-col items-center justify-center py-20 text-center">
                        <Search className="w-16 h-16 text-text-secondary opacity-50 mb-4" />
                        <h3 className="text-xl font-bold text-white mb-2">No results found</h3>
                        <p className="text-text-secondary">Try adjusting your filters to find what you're looking for.</p>
                        <button
                            onClick={() => setFilters({ genre: '', country: '', yearStart: '', yearEnd: '', language: '', sortBy: 'popularity.desc' })}
                            className="mt-6 px-6 py-2 bg-white/10 hover:bg-white/20 text-white rounded-full font-medium transition-colors"
                        >
                            Reset Filters
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6">
                        {results.map((item, index) => (
                            <TitleCard
                                key={`${item.id}-${index}`}
                                title={item}
                            />
                        ))}
                    </div>
                )}

                {/* Loading / Load More */}
                <div className="flex justify-center mt-8 pb-8 w-full">
                    {loading ? (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6 w-full">
                            {[...Array(10)].map((_, i) => (
                                <div key={`skeleton-${i}`} className="animate-pulse bg-white/5 border border-white/10 rounded-2xl aspect-2/3 w-full"></div>
                            ))}
                        </div>
                    ) : hasMore && results.length > 0 ? (
                        <button
                            onClick={loadMore}
                            className="px-8 py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl font-bold text-white transition-all transform hover:scale-105 active:scale-95 shadow-lg flex items-center gap-2"
                        >
                            Load More
                            <ChevronDown className="w-5 h-5" />
                        </button>
                    ) : results.length > 0 ? (
                        <p className="text-text-secondary text-sm font-medium">You've reached the end of the results.</p>
                    ) : null}
                </div>
            </main>
        </div>
    );
}

function FilterSection({ title, options, active, onSelect, isCollapsed, onToggleCollapse }) {
    const entries = Object.entries(options);
    const showMoreTokens = entries.length > 15;

    return (
        <div className="pt-4 border-t border-white/5">
            <button
                className="flex items-center justify-between w-full text-left focus:outline-hidden group"
                onClick={onToggleCollapse}
            >
                <h3 className="text-sm font-bold text-white/70 uppercase tracking-wider group-hover:text-white transition-colors">
                    {title} {active !== '' && <span className="ml-1 px-1.5 py-0.5 bg-primary/20 text-primary text-[10px] rounded-full">1</span>}
                </h3>
                <ChevronRight className={`w-4 h-4 text-text-secondary transition-transform duration-300 ${isCollapsed ? '' : 'rotate-90'}`} />
            </button>

            <div className={`grid transition-all duration-300 ease-in-out ${isCollapsed ? 'grid-rows-[0fr] opacity-0 mt-0' : 'grid-rows-[1fr] opacity-100 mt-3'}`}>
                <div className="overflow-hidden">
                    <div className="flex flex-wrap gap-1.5">
                        {entries.map(([name, val], i) => (
                            <button
                                key={name}
                                onClick={() => onSelect(val)}
                                className={`px-3 py-1.5 text-[11px] font-bold rounded-full transition-all border ${active === val ? 'bg-primary border-primary text-black shadow-[0_0_15px_rgba(255,255,255,0.15)]' : 'bg-surface border-white/5 text-text-secondary hover:bg-white/10 hover:border-white/20 hover:text-white'}`}
                            >
                                {name}
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
