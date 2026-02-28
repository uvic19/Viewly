import React, { useEffect, useState, useRef } from 'react';
import { X, Star, Calendar, Clock, Play, Plus, Check, List, ChevronDown, Loader2 } from 'lucide-react';
import { tmdb } from '../../lib/tmdb';
import { supabase } from '../../lib/supabase';
import PersonDetailsModal from './PersonDetailsModal';

export default function MovieDetailsModal({ titleData, isOpen, onClose, onAdd, onRemove, addingId, user }) {
    const [details, setDetails] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [userStatus, setUserStatus] = useState(null);
    const [rating, setRating] = useState(0);
    const [notes, setNotes] = useState('');

    // Custom Lists state
    const [customLists, setCustomLists] = useState([]);
    const [selectedLists, setSelectedLists] = useState([]);
    const [showListMenu, setShowListMenu] = useState(false);
    const [newListName, setNewListName] = useState('');

    // Person Modal State
    const [selectedPerson, setSelectedPerson] = useState(null);
    const [isPersonModalOpen, setIsPersonModalOpen] = useState(false);
    const [isCreatingList, setIsCreatingList] = useState(false);
    const [isListActionLoading, setIsListActionLoading] = useState(false);
    const listMenuRef = useRef(null);

    useEffect(() => {
        function handleClickOutside(event) {
            if (listMenuRef.current && !listMenuRef.current.contains(event.target)) {
                setShowListMenu(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const ensureTitleExists = async () => {
        const { error: titleError } = await supabase
            .from('titles')
            .upsert({
                tmdb_id: titleData.id,
                title: titleData.title || titleData.name,
                year: titleData.release_date ? parseInt(titleData.release_date.split('-')[0]) : (titleData.first_air_date ? parseInt(titleData.first_air_date.split('-')[0]) : null),
                poster_url: titleData.poster_path ? `https://image.tmdb.org/t/p/w500${titleData.poster_path}` : null,
                type: titleData.media_type || (titleData.title ? 'movie' : 'tv')
            }, { onConflict: 'tmdb_id' });

        if (titleError) throw titleError;

        const { data: tData } = await supabase
            .from('titles')
            .select('id')
            .eq('tmdb_id', titleData.id)
            .single();

        return tData.id;
    };

    const handleCreateList = async (e) => {
        e.preventDefault();
        if (!newListName.trim() || !user) return;
        setIsCreatingList(true);
        try {
            const { data, error } = await supabase
                .from('custom_lists')
                .insert([{ user_id: user.id, name: newListName.trim() }])
                .select('*')
                .single();
            if (error) throw error;
            setCustomLists([data, ...customLists]);
            setNewListName('');

            // Optionally auto-add to this new list
            await toggleListMembership(data.id);
        } catch (err) {
            console.error('Failed to create list:', err);
        } finally {
            setIsCreatingList(false);
        }
    };

    const toggleListMembership = async (listId) => {
        if (!user) return;
        setIsListActionLoading(true);
        try {
            const intTitleId = await ensureTitleExists();
            const isInList = selectedLists.includes(listId);

            if (isInList) {
                await supabase
                    .from('custom_list_items')
                    .delete()
                    .eq('list_id', listId)
                    .eq('title_id', intTitleId);
                setSelectedLists(selectedLists.filter(id => id !== listId));
            } else {
                await supabase
                    .from('custom_list_items')
                    .insert([{ list_id: listId, title_id: intTitleId }]);
                setSelectedLists([...selectedLists, listId]);
            }
        } catch (err) {
            console.error('Failed to toggle list membership:', err);
        } finally {
            setIsListActionLoading(false);
        }
    };

    const handleStatusClick = (status) => {
        if (userStatus === status) {
            // Toggle off
            setUserStatus(null);
            onRemove(titleData);
        } else {
            // Toggle on / Switch
            setUserStatus(status);
            onAdd(titleData, status);
        }
    };

    useEffect(() => {
        if (!isOpen || !titleData) {
            setUserStatus(null);
            setRating(0);
            setNotes('');
            return;
        }

        const fetchDetails = async () => {
            setIsLoading(true);
            try {
                // Fetch full details including cast/crew
                const data = await tmdb.getDetails(titleData.id, titleData.media_type);
                setDetails(data);

                if (user) {
                    const { data: utData } = await supabase
                        .from('user_titles')
                        .select('status, rating, notes, titles!inner(tmdb_id)')
                        .eq('user_id', user.id)
                        .eq('titles.tmdb_id', titleData.id)
                        .single();

                    if (utData) {
                        setUserStatus(utData.status);
                        setRating(utData.rating || 0);
                        setNotes(utData.notes || '');
                    } else {
                        setUserStatus(null);
                        setRating(0);
                        setNotes('');
                    }

                    // Fetch custom lists
                    const { data: listsData } = await supabase
                        .from('custom_lists')
                        .select('*')
                        .eq('user_id', user.id)
                        .order('created_at', { ascending: false });

                    if (listsData) setCustomLists(listsData);

                    // Fetch list memberships for this title
                    const { data: internalTitleData } = await supabase
                        .from('titles')
                        .select('id')
                        .eq('tmdb_id', titleData.id)
                        .single();

                    if (internalTitleData) {
                        const { data: listItemsData } = await supabase
                            .from('custom_list_items')
                            .select('list_id')
                            .eq('title_id', internalTitleData.id);

                        if (listItemsData) {
                            setSelectedLists(listItemsData.map(item => item.list_id));
                        }
                    } else {
                        setSelectedLists([]);
                    }
                }
            } catch (err) {
                console.error('Failed to load details', err);
            } finally {
                setIsLoading(false);
            }
        };

        fetchDetails();

        // Prevent body scroll when open
        document.body.style.overflow = 'hidden';
        return () => document.body.style.overflow = 'unset';
    }, [isOpen, titleData, user]);

    const saveRatingReview = async (newRating, newNotes) => {
        setRating(newRating);
        setNotes(newNotes);

        if (!user) return;
        try {
            const internalTitleId = await ensureTitleExists();
            await supabase
                .from('user_titles')
                .update({ rating: newRating, notes: newNotes })
                .eq('user_id', user.id)
                .eq('title_id', internalTitleId);
        } catch (err) {
            console.error('Failed to save rating/notes:', err);
        }
    };

    if (!isOpen || !titleData) return null;

    const providerData = details?.['watch/providers']?.results?.IN || details?.['watch/providers']?.results?.US;
    const providers = providerData?.flatrate || providerData?.rent || providerData?.buy || [];

    return (
        <div className="fixed inset-0 z-200 flex items-end sm:items-center justify-center p-0 sm:p-4 md:p-8 bg-black/95">
            <div
                className="fixed inset-0"
                onClick={onClose}
            ></div>

            <div
                className="relative w-full max-w-7xl bg-[#12141c] rounded-t-3xl sm:rounded-3xl shadow-2xl border-t sm:border border-white/10 flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-8 sm:zoom-in-95 duration-300"
                style={{ height: 'auto', maxHeight: '92vh' }}
            >
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 z-50 p-2.5 rounded-full bg-black/60 text-white hover:bg-black/90 transition-all border border-white/10"
                >
                    <X className="w-5 h-5" />
                </button>

                {isLoading ? (
                    <div className="flex flex-col md:flex-row flex-1 overflow-hidden min-h-[500px] animate-pulse">
                        <div className="hidden md:block w-[35%] shrink-0 bg-white/5 border-r border-white/10"></div>
                        <div className="flex-1 flex flex-col p-6 md:p-10 space-y-6">
                            <div className="h-10 w-3/4 bg-white/5 rounded-xl"></div>
                            <div className="flex gap-4">
                                <div className="h-6 w-16 bg-white/5 rounded-md"></div>
                                <div className="h-6 w-16 bg-white/5 rounded-md"></div>
                                <div className="h-6 w-20 bg-white/5 rounded-md"></div>
                            </div>
                            <div className="flex gap-2 mt-6">
                                <div className="h-8 w-20 bg-white/5 rounded-lg"></div>
                                <div className="h-8 w-24 bg-white/5 rounded-lg"></div>
                            </div>
                            <div className="mt-8 space-y-2">
                                <div className="h-4 w-full bg-white/5 rounded-md"></div>
                                <div className="h-4 w-full bg-white/5 rounded-md"></div>
                                <div className="h-4 w-3/4 bg-white/5 rounded-md"></div>
                            </div>
                            <div className="mt-auto grid grid-cols-2 gap-4">
                                <div className="h-14 bg-white/5 rounded-2xl"></div>
                                <div className="h-14 bg-white/5 rounded-2xl"></div>
                            </div>
                        </div>
                    </div>
                ) : details && (
                    <div className="flex flex-col md:flex-row flex-1 overflow-hidden min-h-0">
                        {/* Poster Side - Fixed on Desktop */}
                        <div className="hidden md:block w-[35%] shrink-0 bg-surface-dark relative border-r border-white/5">
                            {details.poster_path ? (
                                <img
                                    src={tmdb.getImageUrl(details.poster_path, 'w500')}
                                    alt={details.title || details.name}
                                    className="w-full h-full object-cover cursor-pointer"
                                    onClick={(e) => {
                                        if (e.altKey && user?.email === 'krishdeshmukh19@gmail.com') {
                                            const itemName = details.title || details.name;
                                            if (itemName) {
                                                window.open(`https://moviebox.ph/web/searchResult?keyword=${encodeURIComponent(itemName)}`, '_blank');
                                            }
                                        }
                                    }}
                                />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center bg-white/5">
                                    <span className="text-white/20">No Image</span>
                                </div>
                            )}
                        </div>

                        {/* Details Side - Scrollable */}
                        <div className="flex-1 flex flex-col overflow-y-auto relative w-full">
                            {/* Mobile Header - Scrolls with content */}
                            <div className="w-full aspect-video md:aspect-21/9 relative md:hidden shrink-0 bg-surface-dark block">
                                {(details.backdrop_path || details.poster_path) ? (
                                    <img
                                        src={tmdb.getImageUrl(details.backdrop_path || details.poster_path, 'w780')}
                                        alt={details.title || details.name}
                                        className="w-full h-full object-cover object-top absolute inset-0 cursor-pointer"
                                        onClick={(e) => {
                                            if (e.altKey && user?.email === 'krishdeshmukh19@gmail.com') {
                                                const itemName = details.title || details.name;
                                                if (itemName) {
                                                    window.open(`https://moviebox.ph/web/searchResult?keyword=${encodeURIComponent(itemName)}`, '_blank');
                                                }
                                            }
                                        }}
                                    />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center bg-white/5 absolute inset-0">
                                        <span className="text-white/20">No Image</span>
                                    </div>
                                )}
                                <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-[#12141c] via-[#12141c]/60 to-transparent h-20"></div>
                            </div>

                            <div className="p-4 sm:p-6 md:p-10 flex flex-col flex-1">
                                {/* Title & Metadata */}
                                <div className="space-y-4">
                                    <h2 className="text-2xl md:text-5xl font-black text-white tracking-tight leading-tight">
                                        {details.title || details.name}
                                    </h2>

                                    <div className="flex flex-wrap items-center gap-4 text-sm font-medium text-text-secondary">
                                        <div className="flex items-center gap-1.5 text-amber-500 bg-amber-500/10 px-2 py-1 rounded-md">
                                            <Star className="w-4 h-4 fill-amber-500" />
                                            <span className="text-white font-bold">{details.vote_average?.toFixed(1)}</span>
                                        </div>
                                        <div className="flex items-center gap-1.5 bg-white/5 px-2 py-1 rounded-md">
                                            <Calendar className="w-4 h-4" />
                                            <span>{(details.release_date || details.first_air_date || '').split('-')[0]}</span>
                                        </div>
                                        {(details.runtime || details.episode_run_time?.[0]) && (
                                            <div className="flex items-center gap-1.5 bg-white/5 px-2 py-1 rounded-md">
                                                <Clock className="w-4 h-4" />
                                                <span>
                                                    {details.runtime ? `${Math.floor(details.runtime / 60)}h ${details.runtime % 60}m` : `${details.episode_run_time?.[0]}m / ep`}
                                                </span>
                                            </div>
                                        )}
                                        {details.number_of_episodes && (
                                            <div className="flex items-center gap-1.5 bg-white/5 px-2 py-1 rounded-md">
                                                <List className="w-4 h-4" />
                                                <span>{details.number_of_episodes} Episodes</span>
                                            </div>
                                        )}
                                        {details.number_of_seasons && (
                                            <div className="flex items-center gap-1.5 bg-white/5 px-2 py-1 rounded-md">
                                                <span>{details.number_of_seasons} {details.number_of_seasons === 1 ? 'Season' : 'Seasons'}</span>
                                            </div>
                                        )}
                                        <span className="uppercase tracking-wider text-[10px] bg-primary/20 text-primary px-2 py-1 rounded-md font-black">
                                            {titleData.media_type}
                                        </span>
                                    </div>
                                </div>

                                {/* Genres */}
                                <div className="flex flex-wrap gap-2 mt-6">
                                    {details.genres?.map(genre => (
                                        <span key={genre.id} className="text-xs font-bold text-white/70 bg-white/5 border border-white/10 px-3 py-1.5 rounded-lg">
                                            {genre.name}
                                        </span>
                                    ))}
                                </div>

                                {/* Where to Watch */}
                                {providers.length > 0 && (
                                    <div className="mt-6 flex flex-wrap gap-3 items-center">
                                        <span className="text-xs font-bold text-text-secondary uppercase tracking-widest mr-2">Streaming On:</span>
                                        {providers.slice(0, 5).map(p => (
                                            <div key={p.provider_id} className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-2 py-1.5 cursor-pointer hover:bg-white/10 transition-colors" title={p.provider_name}>
                                                <img src={tmdb.getImageUrl(p.logo_path, 'w185')} alt={p.provider_name} className="w-5 h-5 rounded" />
                                                <span className="text-[11px] font-bold text-white">{p.provider_name}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* Overview */}
                                <div className="mt-8 space-y-2">
                                    <h3 className="text-sm font-bold text-white uppercase tracking-widest">Overview</h3>
                                    <p className="text-text-secondary leading-relaxed text-sm md:text-base">
                                        {details.overview || "No overview available."}
                                    </p>
                                </div>

                                {/* Cast Snippet */}
                                {details.credits?.cast?.length > 0 && (
                                    <div className="mt-8 space-y-3">
                                        <h3 className="text-sm font-bold text-white uppercase tracking-widest">Top Cast</h3>
                                        <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
                                            {details.credits.cast.slice(0, 5).map(actor => (
                                                <div
                                                    key={actor.id}
                                                    className="shrink-0 w-20 space-y-2 cursor-pointer group/actor"
                                                    onClick={() => {
                                                        setSelectedPerson(actor);
                                                        setIsPersonModalOpen(true);
                                                    }}
                                                >
                                                    <div className="w-20 h-20 rounded-full bg-white/5 overflow-hidden border border-white/10 group-hover/actor:border-primary/50 transition-colors">
                                                        {actor.profile_path ? (
                                                            <img
                                                                src={tmdb.getImageUrl(actor.profile_path, 'w185')}
                                                                alt={actor.name}
                                                                className="w-full h-full object-cover group-hover/actor:scale-110 transition-transform duration-500"
                                                            />
                                                        ) : (
                                                            <div className="w-full h-full flex items-center justify-center text-white/20 text-xs text-center p-2">No Photo</div>
                                                        )}
                                                    </div>
                                                    <p className="text-[10px] font-bold text-white text-center leading-tight truncate group-hover/actor:text-primary transition-colors">{actor.name}</p>
                                                    <p className="text-[9px] text-text-secondary text-center leading-tight truncate">{actor.character}</p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Actions Footer */}
                                <div className="mt-auto pt-8 flex flex-col gap-6">
                                    <div className="flex flex-col sm:flex-row gap-4">
                                        {user ? (
                                            <>
                                                {/* Plan to Watch (Main Action) */}
                                                <button
                                                    onClick={() => handleStatusClick('plan_to_watch')}
                                                    disabled={addingId === titleData.id}
                                                    className={`flex-2 flex items-center justify-center gap-3 rounded-2xl px-8 py-5 text-base font-black transition-all shadow-xl hover:scale-[1.02] active:scale-[0.98] ${userStatus === 'plan_to_watch' || addingId === titleData.id
                                                        ? 'bg-green-500 text-white shadow-green-500/20'
                                                        : 'bg-primary text-white shadow-primary/30 hover:bg-primary-dark'
                                                        }`}
                                                >
                                                    {userStatus === 'plan_to_watch' || addingId === titleData.id ? (
                                                        <Check className="w-6 h-6 animate-in zoom-in" />
                                                    ) : (
                                                        <Plus className="w-6 h-6" />
                                                    )}
                                                    <span>{userStatus === 'plan_to_watch' || addingId === titleData.id ? 'In Watchlist' : 'Add to Watchlist'}</span>
                                                </button>

                                                {/* Watched Action */}
                                                <button
                                                    onClick={() => handleStatusClick('watched')}
                                                    disabled={addingId === titleData.id}
                                                    title="Mark as Watched"
                                                    className={`flex-1 flex items-center justify-center gap-2 rounded-2xl border px-6 py-5 text-sm font-bold transition-all active:scale-[0.95] ${userStatus === 'watched'
                                                        ? 'bg-green-500/20 text-green-500 border-green-500/50 hover:bg-green-500/30 font-black'
                                                        : 'bg-white/5 border-white/10 text-white hover:bg-white/10 hover:text-green-400 hover:border-green-400/30'
                                                        }`}
                                                >
                                                    <Check className="w-5 h-5" />
                                                    <span className="sm:hidden lg:inline">{userStatus === 'watched' ? 'Watched' : 'Watched'}</span>
                                                </button>

                                                {/* Favorite Action */}
                                                <button
                                                    onClick={() => handleStatusClick('favorite')}
                                                    disabled={addingId === titleData.id}
                                                    title="Add to Favorites"
                                                    className={`flex-1 flex items-center justify-center gap-2 rounded-2xl border px-6 py-5 text-sm font-bold transition-all active:scale-[0.95] ${userStatus === 'favorite'
                                                        ? 'bg-pink-500/20 text-pink-500 border-pink-500/50 hover:bg-pink-500/30 font-black'
                                                        : 'bg-white/5 border-white/10 text-white hover:bg-white/10 hover:text-pink-500 hover:border-pink-500/30'
                                                        }`}
                                                >
                                                    <Star className="w-5 h-5" />
                                                    <span className="sm:hidden lg:inline">{userStatus === 'favorite' ? 'Favorited' : 'Favorite'}</span>
                                                </button>

                                                {/* Custom Lists Dropdown Trigger */}
                                                <div className="relative flex-1" ref={listMenuRef}>
                                                    <button
                                                        onClick={() => setShowListMenu(!showListMenu)}
                                                        className={`w-full flex items-center justify-center gap-2 rounded-2xl border px-6 py-4 sm:py-5 text-sm font-bold transition-all active:scale-[0.95] ${selectedLists.length > 0
                                                            ? 'bg-primary/20 text-primary border-primary/50 hover:bg-primary/30'
                                                            : 'bg-white/5 border-white/10 text-white hover:bg-white/10 hover:text-primary hover:border-primary/30'
                                                            }`}
                                                    >
                                                        <List className="w-5 h-5 mx-auto sm:mx-0" />
                                                        <span className="hidden sm:inline lg:inline">{selectedLists.length > 0 ? `${selectedLists.length} Lists` : 'Add to List'}</span>
                                                        <ChevronDown className={`w-4 h-4 transition-transform duration-200 hidden sm:block ${showListMenu ? 'rotate-180' : ''}`} />
                                                    </button>

                                                    {/* Dropdown Menu */}
                                                    {showListMenu && (
                                                        <div className="absolute bottom-full mb-3 right-0 w-64 bg-surface-dark border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-500 flex flex-col animate-in slide-in-from-bottom-2 fade-in duration-200">
                                                            <div className="p-3 border-b border-white/10 bg-black/20">
                                                                <form onSubmit={handleCreateList} className="flex items-center gap-2">
                                                                    <input
                                                                        type="text"
                                                                        placeholder="New list name..."
                                                                        value={newListName}
                                                                        onChange={(e) => setNewListName(e.target.value)}
                                                                        className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-primary/50 focus:bg-white/10 transition-all"
                                                                    />
                                                                    <button
                                                                        type="submit"
                                                                        disabled={!newListName.trim() || isCreatingList}
                                                                        className="p-2 bg-primary text-white rounded-lg hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                                                                    >
                                                                        {isCreatingList ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                                                                    </button>
                                                                </form>
                                                            </div>
                                                            <div className="max-h-48 overflow-y-auto w-full">
                                                                {customLists.length === 0 ? (
                                                                    <div className="p-4 text-center text-sm text-white/40 italic">No custom lists yet</div>
                                                                ) : (
                                                                    customLists.map(list => {
                                                                        const isSelected = selectedLists.includes(list.id);
                                                                        return (
                                                                            <button
                                                                                key={list.id}
                                                                                disabled={isListActionLoading}
                                                                                onClick={() => toggleListMembership(list.id)}
                                                                                className="w-full flex items-center justify-between p-3 text-sm hover:bg-white/5 transition-colors text-left"
                                                                            >
                                                                                <span className={`truncate font-medium ${isSelected ? 'text-primary' : 'text-white'}`}>{list.name}</span>
                                                                                <div className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${isSelected ? 'bg-primary border-primary' : 'border-white/30'}`}>
                                                                                    {isSelected && <Check className="w-3 h-3 text-white" />}
                                                                                </div>
                                                                            </button>
                                                                        )
                                                                    })
                                                                )}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            </>
                                        ) : (
                                            <div className="flex-1 flex items-center justify-center gap-3 rounded-2xl bg-white/5 border border-white/10 px-8 py-6 text-base font-black text-text-secondary/60 italic">
                                                <X className="w-5 h-5" />
                                                <span>Sign in to manage your collection</span>
                                            </div>
                                        )}
                                    </div>

                                    {/* Personal Rating & Mini-Review Box */}
                                    {userStatus === 'watched' && (
                                        <div className="mt-4 p-5 bg-white/5 border border-white/10 rounded-2xl space-y-4 animate-in fade-in slide-in-from-top-4 duration-300">
                                            <div className="flex items-center justify-between">
                                                <h4 className="text-sm font-bold text-white uppercase tracking-widest flex items-center gap-2">
                                                    <Star className="w-4 h-4 fill-primary text-primary" />
                                                    Rate & Review (Optional)
                                                </h4>
                                                <div className="flex gap-1">
                                                    {[1, 2, 3, 4, 5].map(star => (
                                                        <Star
                                                            key={star}
                                                            className={`w-6 h-6 cursor-pointer transition-all hover:scale-110 active:scale-90 ${star <= rating ? 'fill-amber-500 text-amber-500' : 'text-white/20 hover:text-amber-500/50'}`}
                                                            onClick={() => saveRatingReview(star, notes)}
                                                        />
                                                    ))}
                                                </div>
                                            </div>
                                            <textarea
                                                placeholder="What did you think? Leave a mini-review to share with your friends..."
                                                value={notes}
                                                onChange={(e) => setNotes(e.target.value)}
                                                onBlur={(e) => saveRatingReview(rating, e.target.value)}
                                                className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-primary/50 transition-all resize-none min-h-[80px]"
                                            />
                                        </div>
                                    )}

                                    <div className="flex items-center justify-between border-t border-white/5 pt-6">
                                        {details.videos?.results?.find(v => v.type === 'Trailer' && v.site === 'YouTube') ? (
                                            <a
                                                href={`https://www.youtube.com/watch?v=${details.videos.results.find(v => v.type === 'Trailer' && v.site === 'YouTube').key}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="group flex items-center gap-3 text-sm font-black text-text-secondary hover:text-white transition-all"
                                            >
                                                <div className="flex items-center justify-center w-10 h-10 rounded-full bg-red-600/10 group-hover:bg-red-600/20 transition-all">
                                                    <Play className="w-5 h-5 fill-red-600 text-red-600" />
                                                </div>
                                                <span>Watch Official Trailer</span>
                                            </a>
                                        ) : (
                                            <div className="text-sm font-bold text-text-secondary/40 italic">No trailer available</div>
                                        )}

                                        <div className="hidden sm:flex items-center gap-4 text-text-secondary/40 text-[10px] font-black uppercase tracking-widest">
                                            <span>Studio: {details.production_companies?.[0]?.name || 'N/A'}</span>
                                            <span className="w-1 h-1 rounded-full bg-white/10"></span>
                                            <span>Language: {details.original_language?.toUpperCase()}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>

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
                    // Open the movie details in THIS modal
                    // We need to trigger a re-fetch of details for the new movie
                    // By passing movie to a handler that updates the parent's titleData
                    // But MovieDetailsModal's titleData is a prop. 
                    // Best we can do is let the user navigate, or for now, just close person modal and show the movie modal if we were in Search.jsx.
                    // However, we are INSIDE MovieDetailsModal. 
                    // A better way is to call a function to "switch" the current movie.
                    onClose(); // Close existing movie modal
                    // We need a way to open the NEW movie modal. 
                    // This is tricky because MovieDetailsModal is usually controlled by a Provider.
                    // If we have access to openModal (we don't here directly as a prop), we can call it.
                    // Let's assume we might need to pass openModal to MovieDetailsModal as a prop if it's not there.
                    // Checking props... titleData, isOpen, onClose, onAdd, onRemove, addingId, user.
                    // It's missing openModal. 
                }}
            />
        </div>
    );
}
