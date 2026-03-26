import React, { useState, useEffect, useMemo } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { Play, Grid, List as ListIcon, Search, ArrowLeft, Bookmark, Film, Star, Clock, Trash2, Check, SlidersHorizontal, ChevronRight, ChevronDown } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { tmdb } from '../lib/tmdb'
import { useAuth } from '../context/AuthContext'
import { useModal } from '../context/ModalContext'

const DEFAULT_COLLECTIONS = {
    'plan_to_watch': { name: 'Watchlist', icon: Clock, color: 'text-indigo-500', bgColor: 'bg-indigo-500/10' },
    'watched': { name: 'Watched', icon: Play, color: 'text-green-500', bgColor: 'bg-green-500/10' },
    'favorite': { name: 'Favorites', icon: Star, color: 'text-rose-500', bgColor: 'bg-rose-500/10' }
}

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
    'Recently Added': 'date_desc',
    'Oldest Added': 'date_asc',
    'Hottest': 'popularity.desc',
    'Latest Release': 'primary_release_date.desc',
    'Rating': 'vote_average.desc',
    'Revenue': 'revenue.desc',
    'Title (A-Z)': 'title_asc',
    'Title (Z-A)': 'title_desc',
};

function FilterSection({ title, options, active, onSelect, isCollapsed, onToggleCollapse }) {
    const entries = Object.entries(options);
    
    return (
        <div className="pt-4 border-t border-white/5">
            <button
                className="flex items-center justify-between w-full text-left focus:outline-none group"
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
                        {entries.map(([name, val]) => (
                            <button
                                key={name}
                                onClick={() => onSelect(val)}
                                className={`px-3 py-1.5 text-[11px] font-medium rounded-full transition-all border ${active === val ? 'bg-primary border-primary text-white shadow-[0_0_8px_rgba(59,130,246,0.3)]' : 'bg-surface border-white/5 text-text-secondary hover:bg-white/10 hover:border-white/20 hover:text-white'}`}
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

export default function ListDetails() {
    const { id } = useParams()
    const { user } = useAuth()
    const { openModal } = useModal()
    const navigate = useNavigate()

    const [listData, setListData] = useState(null)
    const [titles, setTitles] = useState([])
    const [tmdbDetails, setTmdbDetails] = useState({})
    const [isLoading, setIsLoading] = useState(true)
    const [viewMode, setViewMode] = useState('grid')
    
    const [filters, setFilters] = useState({
        searchQuery: '',
        sortBy: 'date_desc',
        type: 'all',
        genre: '',
        yearStart: '',
        yearEnd: '',
        language: '',
    })

    const [collapsedFilters, setCollapsedFilters] = useState({
        genre: false,
        yearRange: false,
        language: false,
    })

    const isDefault = Object.keys(DEFAULT_COLLECTIONS).includes(id)
    const defaultInfo = isDefault ? DEFAULT_COLLECTIONS[id] : null
    const ListIconCmp = defaultInfo ? defaultInfo.icon : ListIcon

    const toggleFilterCollapse = (key) => setCollapsedFilters(prev => ({ ...prev, [key]: !prev[key] }))

    useEffect(() => {
        if (!user || !id) return;

        const fetchList = async () => {
            setIsLoading(true)
            try {
                if (isDefault) {
                    setListData({ name: defaultInfo.name, type: 'default' })

                    const { data, error } = await supabase
                        .from('user_titles')
                        .select('*, titles(*)')
                        .eq('user_id', user.id)
                        .eq('status', id)

                    if (error) throw error
                    setTitles(data || [])
                } else {
                    const { data: listDetails, error: listError } = await supabase
                        .from('custom_lists')
                        .select('*')
                        .eq('id', id)
                        .single()

                    if (listError) throw listError
                    setListData({ ...listDetails, type: 'custom' })

                    const { data: itemsData, error: itemsError } = await supabase
                        .from('custom_list_items')
                        .select('*, titles(*)')
                        .eq('list_id', id)

                    if (itemsError) throw itemsError
                    setTitles(itemsData || [])
                }
            } catch (err) {
                console.error('Failed to fetch list:', err)
            } finally {
                setIsLoading(false)
            }
        }

        fetchList()
    }, [id, user, isDefault])

    // Load TMDB details lazily for advanced filtering & sorting
    useEffect(() => {
        const fetchMissingDetails = async () => {
            const missing = titles.filter(t => !tmdbDetails[t.titles.tmdb_id]);
            if (missing.length === 0) return;
            
            missing.forEach(async (item) => {
                try {
                    const id = item.titles.tmdb_id;
                    const type = item.titles.type;
                    const res = await tmdb.getDetails(id, type);
                    setTmdbDetails(prev => ({ ...prev, [id]: res }));
                } catch (err) {
                    // Ignore errors, we just don't get the filter enhancements
                }
            })
        }
        fetchMissingDetails();
    }, [titles])

    const handleRemoveItem = async (e, item) => {
        e.preventDefault();
        e.stopPropagation();

        try {
            if (isDefault) {
                const { error } = await supabase
                    .from('user_titles')
                    .delete()
                    .eq('id', item.id);
                if (error) throw error;
            } else {
                const { error } = await supabase
                    .from('custom_list_items')
                    .delete()
                    .eq('id', item.id);
                if (error) throw error;
            }

            setTitles(titles.filter(t => t.id !== item.id));
        } catch (err) {
            console.error('Failed to remove item:', err);
        }
    }

    const handleToggleWatched = async (e, item) => {
        e.preventDefault();
        e.stopPropagation();

        try {
            const internalTitleId = item.titles.id;

            const { error: statusError } = await supabase
                .from('user_titles')
                .upsert({
                    user_id: user.id,
                    title_id: internalTitleId,
                    status: 'watched'
                }, { onConflict: 'user_id,title_id' });

            if (statusError) throw statusError;

            if (!isDefault) {
                await supabase
                    .from('custom_list_items')
                    .delete()
                    .eq('id', item.id);
            }

            if (id !== 'watched') {
                 setTitles(titles.filter(t => t.id !== item.id));
            }
        } catch (err) {
            console.error('Failed to mark as watched:', err);
        }
    }

    const filteredTitles = useMemo(() => {
        let result = [...titles];

        if (filters.searchQuery.trim()) {
            result = result.filter(item =>
                item.titles.title.toLowerCase().includes(filters.searchQuery.toLowerCase())
            );
        }

        if (filters.type !== 'all') {
            result = result.filter(item => item.titles.type === filters.type);
        }

        if (filters.yearStart) {
            result = result.filter(item => item.titles.year && parseInt(item.titles.year) >= parseInt(filters.yearStart));
        }
        if (filters.yearEnd) {
            result = result.filter(item => item.titles.year && parseInt(item.titles.year) <= parseInt(filters.yearEnd));
        }

        // Advanced local filtering using TMDB details
        if (filters.genre) {
            result = result.filter(item => {
                const details = tmdbDetails[item.titles.tmdb_id];
                if (!details) return true; // keep if loading
                return details.genres?.some(g => g.id.toString() === filters.genre);
            });
        }
        if (filters.language) {
            result = result.filter(item => {
                const details = tmdbDetails[item.titles.tmdb_id];
                if (!details) return true;
                return details.original_language === filters.language;
            });
        }

        // Sort
        result.sort((a, b) => {
            const detailsA = tmdbDetails[a.titles.tmdb_id];
            const detailsB = tmdbDetails[b.titles.tmdb_id];
            
            switch (filters.sortBy) {
                case 'popularity.desc':
                    return (detailsB?.popularity || 0) - (detailsA?.popularity || 0);
                case 'vote_average.desc':
                    return (detailsB?.vote_average || 0) - (detailsA?.vote_average || 0);
                case 'revenue.desc':
                    return (detailsB?.revenue || 0) - (detailsA?.revenue || 0);
                case 'primary_release_date.desc':
                    const dateA = new Date(detailsA?.release_date || detailsA?.first_air_date || a.titles.year || 0);
                    const dateB = new Date(detailsB?.release_date || detailsB?.first_air_date || b.titles.year || 0);
                    return dateB - dateA;
                case 'title_asc':
                    return a.titles.title.localeCompare(b.titles.title);
                case 'title_desc':
                    return b.titles.title.localeCompare(a.titles.title);
                case 'date_asc':
                    return new Date(a.created_at || 0) - new Date(b.created_at || 0);
                case 'date_desc':
                default:
                    return new Date(b.created_at || 0) - new Date(a.created_at || 0);
            }
        });

        return result;
    }, [titles, filters, tmdbDetails])

    if (!user) {
        return (
            <div className="flex flex-col items-center justify-center py-20">
                <h2 className="text-2xl font-bold text-white">Please sign in to view this list</h2>
            </div>
        )
    }

    return (
        <div className="flex flex-col lg:flex-row min-h-screen pt-4 md:pt-8 pb-20 fade-in px-4 lg:px-8 max-w-[1600px] mx-auto gap-8">
            {/* Sidebar Filters */}
            <aside className="w-full lg:w-72 shrink-0 lg:sticky lg:top-24 lg:h-[calc(100vh-8rem)] order-2 lg:order-1">
                <div className="bg-surface-dark border border-white/5 rounded-2xl p-6 shadow-xl backdrop-blur-md h-full overflow-y-auto scrollbar-thin scrollbar-thumb-white/10 hover:scrollbar-thumb-white/20">
                    <div className="flex items-center gap-3 mb-6">
                        <SlidersHorizontal className="w-6 h-6 text-primary" />
                        <h2 className="text-xl font-bold">Filter List</h2>
                    </div>

                    {/* Type Toggle */}
                    <div className="flex bg-white/5 rounded-lg p-1 mb-6">
                        <button
                            onClick={() => setFilters(prev => ({ ...prev, type: 'all' }))}
                            className={`flex-[0.8] py-1.5 text-xs font-semibold rounded-md transition-all ${filters.type === 'all' ? 'bg-primary text-white shadow-md' : 'text-text-secondary hover:text-white'}`}
                        >
                            All
                        </button>
                        <button
                            onClick={() => setFilters(prev => ({ ...prev, type: 'movie' }))}
                            className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all ${filters.type === 'movie' ? 'bg-primary text-white shadow-md' : 'text-text-secondary hover:text-white'}`}
                        >
                            Movies
                        </button>
                        <button
                            onClick={() => setFilters(prev => ({ ...prev, type: 'tv' }))}
                            className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all ${filters.type === 'tv' ? 'bg-primary text-white shadow-md' : 'text-text-secondary hover:text-white'}`}
                        >
                            TV Shows
                        </button>
                    </div>

                    <div className="space-y-6">
                        {/* Search */}
                        <div>
                            <div className="relative w-full">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40 w-4 h-4" />
                                <input
                                    type="text"
                                    value={filters.searchQuery}
                                    onChange={(e) => setFilters(prev => ({ ...prev, searchQuery: e.target.value }))}
                                    placeholder="Search this list..."
                                    className="w-full bg-background border border-white/10 rounded-lg py-2 pl-9 pr-4 text-sm text-white focus:outline-none focus:border-primary/50 transition-all font-medium placeholder-white/30"
                                />
                            </div>
                        </div>

                        {/* Sort By */}
                        <div className="pt-4 border-t border-white/5">
                            <h3 className="text-sm font-bold text-white/70 uppercase tracking-wider mb-3">Sort By</h3>
                            <div className="relative">
                                <select
                                    value={filters.sortBy}
                                    onChange={(e) => setFilters(prev => ({ ...prev, sortBy: e.target.value }))}
                                    className="w-full bg-background border border-white/10 rounded-lg py-2 pl-3 pr-8 text-sm text-white hover:border-primary/50 focus:outline-none focus:border-primary/50 transition-all font-medium appearance-none cursor-pointer"
                                >
                                    {Object.entries(SORT_BY).map(([key, val]) => (
                                        <option key={val} value={val} className="bg-surface-dark text-white">{key}</option>
                                    ))}
                                </select>
                                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-white/40 text-[10px]">
                                    ▼
                                </div>
                            </div>
                        </div>
                        
                        <FilterSection
                            title="Genre"
                            options={GENRES}
                            active={filters.genre}
                            isCollapsed={collapsedFilters.genre}
                            onToggleCollapse={() => toggleFilterCollapse('genre')}
                            onSelect={(val) => setFilters(prev => ({ ...prev, genre: val }))}
                        />

                        <div className="pt-4 border-t border-white/5">
                            <button
                                className="flex items-center justify-between w-full text-left focus:outline-none group"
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
                                            className="w-full bg-background border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white placeholder-white/30 focus:outline-none focus:border-primary/50 transition-colors"
                                            value={filters.yearStart}
                                            onChange={(e) => setFilters(prev => ({ ...prev, yearStart: e.target.value }))}
                                        />
                                        <span className="text-text-secondary font-medium">-</span>
                                        <input
                                            type="number"
                                            placeholder="To"
                                            min="1900"
                                            max="2030"
                                            className="w-full bg-background border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white placeholder-white/30 focus:outline-none focus:border-primary/50 transition-colors"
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
            <main className="flex-1 min-w-0 order-1 lg:order-2">
                {/* Header */}
                <div className="flex flex-col gap-6 mb-8">
                    <button
                        onClick={() => navigate('/library')}
                        className="flex items-center gap-2 text-sm font-bold text-text-secondary hover:text-white transition-colors w-fit"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Back to My Lists
                    </button>

                    <div className="flex sm:flex-row flex-col sm:items-center justify-between gap-6">
                        <div className="flex items-center gap-4 sm:gap-6">
                            <div className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center border border-white/10 shrink-0 ${defaultInfo?.color || 'text-primary'} ${defaultInfo?.bgColor || 'bg-surface-dark'}`}>
                                <ListIconCmp className="w-6 h-6 sm:w-8 sm:h-8" />
                            </div>
                            <div>
                                <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white mb-1">
                                    {isLoading ? 'Loading...' : listData?.name}
                                </h1>
                                <p className="text-xs sm:text-sm text-text-secondary font-medium uppercase tracking-wider">
                                    {filteredTitles.length} {filteredTitles.length === 1 ? 'item' : 'items'} 
                                    {filteredTitles.length !== titles.length && ` (of ${titles.length})`}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-1 bg-surface-dark p-1 rounded-xl border border-white/5 self-start sm:self-auto shrink-0">
                            <button
                                onClick={() => setViewMode('grid')}
                                className={`p-2 rounded-lg transition-all ${viewMode === 'grid' ? 'bg-primary text-white shadow-md' : 'text-text-secondary hover:text-white'}`}
                                title="Grid View"
                            >
                                <Grid className="w-5 h-5" />
                            </button>
                            <button
                                onClick={() => setViewMode('list')}
                                className={`p-2 rounded-lg transition-all ${viewMode === 'list' ? 'bg-primary text-white shadow-md' : 'text-text-secondary hover:text-white'}`}
                                title="List View"
                            >
                                <ListIcon className="w-5 h-5" />
                            </button>
                        </div>
                    </div>
                </div>

                {/* List Content */}
                {isLoading ? (
                    <div className={`grid gap-4 md:gap-6 ${viewMode === 'grid' ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5' : 'grid-cols-1'}`}>
                        {[...Array(12)].map((_, i) => (
                            viewMode === 'grid' ? (
                                <div key={`skeleton-${i}`} className="animate-pulse bg-white/5 border border-white/10 rounded-2xl aspect-2/3 w-full"></div>
                            ) : (
                                <div key={`skeleton-${i}`} className="animate-pulse bg-white/5 border border-white/10 rounded-3xl h-32 w-full flex items-center p-4">
                                    <div className="h-24 w-16 bg-white/10 rounded shrink-0"></div>
                                    <div className="ml-4 space-y-2 grow">
                                        <div className="h-5 w-1/3 bg-white/10 rounded-md"></div>
                                        <div className="h-4 w-1/4 bg-white/5 rounded-md"></div>
                                    </div>
                                </div>
                            )
                        ))}
                    </div>
                ) : filteredTitles.length > 0 ? (
                    <div className={`grid gap-4 md:gap-6 ${viewMode === 'grid' ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5' : 'grid-cols-1'}`}>
                        {filteredTitles.map((item) => (
                            <div
                                key={item.id}
                                onClick={(e) => {
                                    if (e.altKey && user?.email === 'krishdeshmukh19@gmail.com') {
                                        const itemName = item.titles?.title;
                                        if (itemName) {
                                            window.open(`https://moviebox.ph/web/searchResult?keyword=${encodeURIComponent(itemName)}`, '_blank');
                                        }
                                        return;
                                    }
                                    openModal({ ...item.titles, id: item.titles.tmdb_id, media_type: item.titles.type });
                                }}
                                className={`group relative transition-all cursor-pointer ${viewMode === 'list' ? 'flex items-center gap-6 p-4 bg-surface-dark rounded-2xl hover:bg-surface-hover border border-white/5' : ''}`}
                            >
                                <div className={`relative overflow-hidden rounded-xl bg-surface-dark shadow-md transition-all duration-300 group-hover:-translate-y-2 group-hover:shadow-xl group-hover:shadow-primary/10 ${viewMode === 'list' ? 'w-24 aspect-2/3 shrink-0' : 'aspect-2/3 w-full'}`}>
                                    {item.titles.poster_url ? (
                                        <img
                                            src={item.titles.poster_url}
                                            alt={item.titles.title}
                                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110 opacity-90 group-hover:opacity-100"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center bg-white/5">
                                            <Film className="w-8 h-8 text-white/20" />
                                        </div>
                                    )}
                                    <div className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-300 group-hover:opacity-100 bg-black/40 backdrop-blur-[2px]">
                                        <Play className="w-10 h-10 text-white fill-white" />
                                    </div>
                                </div>
                                <div className={viewMode === 'list' ? 'flex-1 space-y-2' : 'mt-3 space-y-1'}>
                                    <h3 className="truncate text-base font-bold text-white group-hover:text-primary transition-colors">{item.titles.title}</h3>
                                    <div className="flex items-center gap-3">
                                        <span className="text-xs font-medium text-text-secondary">{item.titles.year}</span>
                                        <span className="uppercase tracking-wider text-[10px] bg-white/10 px-1.5 rounded text-white/70">
                                            {item.titles.type}
                                        </span>
                                    </div>
                                </div>

                                <div className="absolute top-2 right-2 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all">
                                    {id !== 'watched' && (
                                        <button
                                            onClick={(e) => handleToggleWatched(e, item)}
                                            className="p-2 rounded-xl bg-black/60 backdrop-blur-md hover:bg-green-500 text-white/70 hover:text-white transition-all shadow-lg border border-white/10"
                                            title="Mark as watched"
                                        >
                                            <Check className="w-4 h-4" />
                                        </button>
                                    )}
                                    <button
                                        onClick={(e) => handleRemoveItem(e, item)}
                                        className="p-2 rounded-xl bg-black/60 backdrop-blur-md hover:bg-red-500/90 text-white/70 hover:text-white transition-all shadow-lg border border-white/10"
                                        title="Remove from list"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center py-20 bg-surface-dark rounded-3xl border border-white/5 border-dashed h-full min-h-[400px]">
                        <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mb-6">
                            <Bookmark className="w-10 h-10 text-white/20" />
                        </div>
                        <h3 className="text-xl font-bold text-white mb-2">No items found</h3>
                        <p className="text-text-secondary mb-8 text-center max-w-sm">
                            {(filters.searchQuery || filters.type !== 'all' || filters.yearStart || filters.yearEnd || filters.genre || filters.language) 
                                ? "Nobody's home! Try adjusting your filters." 
                                : "This list is currently empty."}
                        </p>
                    </div>
                )}
            </main>
        </div>
    )
}
