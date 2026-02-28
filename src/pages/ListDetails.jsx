import React, { useState, useEffect, useMemo } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { Play, Grid, List as ListIcon, Search, MoreVertical, ArrowLeft, Bookmark, Film, Star, Clock, Trash2, Check } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { useModal } from '../context/ModalContext'

const DEFAULT_COLLECTIONS = {
    'plan_to_watch': { name: 'Watchlist', icon: Clock, color: 'text-indigo-500' },
    'watched': { name: 'Watched', icon: Play, color: 'text-green-500' },
    'favorite': { name: 'Favorites', icon: Star, color: 'text-rose-500' }
}

export default function ListDetails() {
    const { id } = useParams()
    const { user } = useAuth()
    const { openModal } = useModal()
    const navigate = useNavigate()

    const [listData, setListData] = useState(null)
    const [titles, setTitles] = useState([])
    const [isLoading, setIsLoading] = useState(true)
    const [viewMode, setViewMode] = useState('grid')
    const [searchQuery, setSearchQuery] = useState('')
    const [sortBy, setSortBy] = useState('date_desc')

    const isDefault = Object.keys(DEFAULT_COLLECTIONS).includes(id)
    const defaultInfo = isDefault ? DEFAULT_COLLECTIONS[id] : null
    const ListIconCmp = defaultInfo ? defaultInfo.icon : ListIcon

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
                    // Fetch custom list details
                    const { data: listDetails, error: listError } = await supabase
                        .from('custom_lists')
                        .select('*')
                        .eq('id', id)
                        .single()

                    if (listError) throw listError
                    setListData({ ...listDetails, type: 'custom' })

                    // Fetch items in the list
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

    const handleRemoveItem = async (e, item) => {
        e.preventDefault();
        e.stopPropagation();

        try {
            if (isDefault) {
                // Remove from default list (user_titles)
                const { error } = await supabase
                    .from('user_titles')
                    .delete()
                    .eq('id', item.id);
                if (error) throw error;
            } else {
                // Remove from custom list (custom_list_items)
                const { error } = await supabase
                    .from('custom_list_items')
                    .delete()
                    .eq('id', item.id);
                if (error) throw error;
            }

            // Update UI list without reloading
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

            // Update or Upsert in user_titles for the 'watched' status
            const { error: statusError } = await supabase
                .from('user_titles')
                .upsert({
                    user_id: user.id,
                    title_id: internalTitleId,
                    status: 'watched'
                }, { onConflict: 'user_id,title_id' });

            if (statusError) throw statusError;

            // If it was in a custom list, remove it from that list too
            if (!isDefault) {
                await supabase
                    .from('custom_list_items')
                    .delete()
                    .eq('id', item.id);
            }

            // Update UI list
            setTitles(titles.filter(t => t.id !== item.id));
        } catch (err) {
            console.error('Failed to mark as watched:', err);
        }
    }

    const filteredTitles = useMemo(() => {
        let result = [...titles];

        // Search
        if (searchQuery.trim()) {
            result = result.filter(item =>
                item.titles.title.toLowerCase().includes(searchQuery.toLowerCase())
            );
        }

        // Sort
        result.sort((a, b) => {
            switch (sortBy) {
                case 'title_asc':
                    return a.titles.title.localeCompare(b.titles.title);
                case 'title_desc':
                    return b.titles.title.localeCompare(a.titles.title);
                case 'year_desc':
                    return (parseInt(b.titles.year) || 0) - (parseInt(a.titles.year) || 0);
                case 'year_asc':
                    return (parseInt(a.titles.year) || 0) - (parseInt(b.titles.year) || 0);
                case 'date_asc':
                    return new Date(a.created_at || 0) - new Date(b.created_at || 0);
                case 'date_desc':
                default:
                    return new Date(b.created_at || 0) - new Date(a.created_at || 0);
            }
        });

        return result;
    }, [titles, searchQuery, sortBy])

    if (!user) {
        return (
            <div className="flex flex-col items-center justify-center py-20">
                <h2 className="text-2xl font-bold text-white">Please sign in to view this list</h2>
            </div>
        )
    }

    return (
        <div className="flex-1 w-full max-w-[1440px] px-4 py-8 md:px-10 lg:px-16 mx-auto space-y-10">
            {/* Header */}
            <div className="flex flex-col gap-6">
                <button
                    onClick={() => navigate('/library')}
                    className="flex items-center gap-2 text-sm font-bold text-text-secondary hover:text-white transition-colors w-fit"
                >
                    <ArrowLeft className="w-4 h-4" />
                    Back to My Lists
                </button>

                <div className="flex items-center gap-4 sm:gap-6">
                    <div className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center bg-surface-dark border border-white/10 shrink-0 ${defaultInfo?.color || 'text-primary'}`}>
                        <ListIconCmp className="w-6 h-6 sm:w-8 sm:h-8" />
                    </div>
                    <div>
                        <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white mb-1">
                            {isLoading ? 'Loading...' : listData?.name}
                        </h1>
                        <p className="text-xs sm:text-sm text-text-secondary font-medium uppercase tracking-wider">
                            {titles.length} {titles.length === 1 ? 'item' : 'items'}
                        </p>
                    </div>
                </div>
            </div>

            {/* Content Controls */}
            <div className="flex flex-col sm:flex-row gap-4 justify-between items-center py-4 border-y border-white/5">
                <div className="relative flex-1 max-w-md w-full">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40 w-5 h-5" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={`Search in ${listData?.name || 'list'}...`}
                        className="w-full bg-white/5 border border-white/5 rounded-xl py-2.5 pl-10 pr-4 text-xs sm:text-sm text-white focus:outline-none focus:border-primary/50 transition-all font-medium"
                    />
                </div>
                <div className="flex items-center gap-3 self-end sm:self-auto">
                    <div className="relative">
                        <select
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value)}
                            className="bg-surface-dark border border-white/10 rounded-xl py-2 pl-4 pr-8 text-xs sm:text-sm text-text-secondary hover:text-white focus:outline-none focus:border-primary/50 transition-all font-medium appearance-none cursor-pointer"
                        >
                            <option value="date_desc">Recently Added</option>
                            <option value="date_asc">Oldest Added</option>
                            <option value="title_asc">Title (A-Z)</option>
                            <option value="title_desc">Title (Z-A)</option>
                            <option value="year_desc">Year (Newest)</option>
                            <option value="year_asc">Year (Oldest)</option>
                        </select>
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-white/40 text-[10px]">
                            ▼
                        </div>
                    </div>

                    <div className="flex items-center gap-1 bg-surface-dark p-1 rounded-xl border border-white/5">
                        <button
                            onClick={() => setViewMode('grid')}
                            className={`p-2 rounded-lg transition-all ${viewMode === 'grid' ? 'bg-primary text-white shadow-md' : 'text-text-secondary hover:text-white'}`}
                        >
                            <Grid className="w-4 h-4 sm:w-5 sm:h-5" />
                        </button>
                        <button
                            onClick={() => setViewMode('list')}
                            className={`p-2 rounded-lg transition-all ${viewMode === 'list' ? 'bg-primary text-white shadow-md' : 'text-text-secondary hover:text-white'}`}
                        >
                            <ListIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                        </button>
                    </div>
                </div>
            </div>

            {/* List Content */}
            {isLoading ? (
                <div className={`grid gap-6 ${viewMode === 'grid' ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6' : 'grid-cols-1'}`}>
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
                <div className={`grid gap-6 ${viewMode === 'grid' ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6' : 'grid-cols-1'}`}>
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
                                <button
                                    onClick={(e) => handleToggleWatched(e, item)}
                                    className="p-2 rounded-xl bg-black/60 backdrop-blur-md hover:bg-green-500 text-white/70 hover:text-white transition-all shadow-lg border border-white/10"
                                    title="Mark as watched"
                                >
                                    <Check className="w-4 h-4" />
                                </button>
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
                <div className="flex flex-col items-center justify-center py-20 bg-surface-dark rounded-3xl border border-white/5 border-dashed">
                    <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mb-6">
                        <Bookmark className="w-10 h-10 text-white/20" />
                    </div>
                    <h3 className="text-xl font-bold text-white mb-2">No items found</h3>
                    <p className="text-text-secondary mb-8 text-center max-w-sm">
                        {searchQuery ? `No results for "${searchQuery}" in this list.` : "This list is currently empty."}
                    </p>
                </div>
            )}
        </div>
    )
}
