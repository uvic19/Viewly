import React, { useState, useEffect } from 'react';
import { Plus, Users, Search, Focus, Sparkles, Star, ThumbsUp, X, Check, Play, Copy, ExternalLink, Trash2, LayoutGrid, MessageSquare, RotateCcw, ChevronLeft, Loader2, LogOut, Film } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { tmdb, TMDB_IMAGE_SIZES } from '../lib/tmdb';
import { useModal } from '../context/ModalContext';

export default function Rooms() {
    const { user } = useAuth();
    const { openModal } = useModal();

    // UI State
    const [viewMode, setViewMode] = useState('list'); // 'list' or 'room'
    const [activeRoom, setActiveRoom] = useState(null);
    const [rooms, setRooms] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [activeRoomMembers, setActiveRoomMembers] = useState([]);

    // Forms state
    const [showCreateMenu, setShowCreateMenu] = useState(false);
    const [showJoinMenu, setShowJoinMenu] = useState(false);
    const [newRoomName, setNewRoomName] = useState('');
    const [joinCode, setJoinCode] = useState('');
    const [actionLoading, setActionLoading] = useState(false);

    // Room details state
    const [roomTitles, setRoomTitles] = useState([]);
    const [roomLoading, setRoomLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [isSearching, setIsSearching] = useState(false);
    const [isSearchFuzzy, setIsSearchFuzzy] = useState(false);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (user) {
            fetchMyRooms();
        } else {
            setRooms([]);
            setIsLoading(false);
        }
    }, [user]);

    const fetchMyRooms = async () => {
        setIsLoading(true);
        try {
            const { data, error } = await supabase
                .from('rooms')
                .select('*, room_members!inner(role, joined_at)')
                .eq('room_members.user_id', user.id)
                .order('created_at', { ascending: false });

            if (error) throw error;
            setRooms(data || []);
        } catch (err) {
            console.error('Error fetching rooms:', err);
        } finally {
            setIsLoading(false);
        }
    };

    const handleCreateRoom = async (e) => {
        e.preventDefault();
        if (!newRoomName.trim() || !user) return;
        setActionLoading(true);
        try {
            // Generate a 6 character pseudo-random alphanumeric code
            const inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase();

            const { data: newRoom, error: roomError } = await supabase
                .from('rooms')
                .insert([{ name: newRoomName.trim(), owner_id: user.id, invite_code: inviteCode, visibility: 'private' }])
                .select()
                .single();

            if (roomError) throw roomError;

            const { error: memberError } = await supabase
                .from('room_members')
                .insert([{ room_id: newRoom.id, user_id: user.id, role: 'owner' }]);

            if (memberError) throw memberError;

            setNewRoomName('');
            setShowCreateMenu(false);
            await fetchMyRooms();
            openRoom(newRoom);
        } catch (err) {
            console.error('Failed to create room:', err);
            alert('Failed to create room.');
        } finally {
            setActionLoading(false);
        }
    };

    const handleJoinRoom = async (e) => {
        e.preventDefault();
        if (!joinCode.trim() || !user) return;
        setActionLoading(true);
        try {
            // Find room by code
            const { data: room, error: findError } = await supabase
                .from('rooms')
                .select('*')
                .eq('invite_code', joinCode.trim().toUpperCase())
                .single();

            if (findError || !room) {
                alert('Invalid invite code.');
                return;
            }

            // Check if already a member
            const { data: existing } = await supabase
                .from('room_members')
                .select('*')
                .eq('room_id', room.id)
                .eq('user_id', user.id)
                .single();

            if (existing) {
                alert('You are already in this room.');
                setShowJoinMenu(false);
                setJoinCode('');
                openRoom(room);
                return;
            }

            // Join room
            const { error: joinError } = await supabase
                .from('room_members')
                .insert([{ room_id: room.id, user_id: user.id, role: 'member' }]);

            if (joinError) throw joinError;

            setJoinCode('');
            setShowJoinMenu(false);
            await fetchMyRooms();
            openRoom(room);
        } catch (err) {
            console.error('Failed to join room:', err);
            alert('Failed to join room.');
        } finally {
            setActionLoading(false);
        }
    };

    const openRoom = (room) => {
        setActiveRoom(room);
        setViewMode('room');
        fetchRoomTitles(room.id);
        fetchRoomMembers(room.id);
    };

    const fetchRoomMembers = async (roomId) => {
        try {
            const { data, error } = await supabase
                .from('room_members')
                .select('user_id, role, profiles(name, avatar_url)')
                .eq('room_id', roomId);

            if (error) throw error;
            setActiveRoomMembers(data || []);
        } catch (err) {
            console.error('Failed to fetch room members:', err);
        }
    };

    const handleLeaveRoom = async (e, roomToLeave) => {
        if (e) e.stopPropagation();

        const isOwner = roomToLeave.owner_id === user.id;
        const msg = isOwner
            ? `Are you sure you want to delete "${roomToLeave.name}"? This action cannot be undone and will remove all members.`
            : `Are you sure you want to leave "${roomToLeave.name}"?`;

        if (!window.confirm(msg)) return;

        try {
            if (isOwner) {
                await supabase.from('rooms').delete().eq('id', roomToLeave.id);
            } else {
                await supabase.from('room_members').delete().eq('room_id', roomToLeave.id).eq('user_id', user.id);
            }

            if (activeRoom && activeRoom.id === roomToLeave.id) {
                setActiveRoom(null);
                setViewMode('list');
            }

            await fetchMyRooms();
        } catch (err) {
            console.error('Error leaving room:', err);
            alert('Failed to leave room.');
        }
    };

    const fetchRoomTitles = async (roomId) => {
        setRoomLoading(true);
        try {
            // First we need the basic join to get titles, then we will also check if the user voted.
            // A more complex query could do this in one pass, but doing it safely with RLS:
            // Fetch titles in room
            const { data: rtData, error: rtError } = await supabase
                .from('room_titles')
                .select('*, titles(*)')
                .eq('room_id', roomId)
                .order('average_rating', { ascending: false })
                .order('added_at', { ascending: true });

            if (rtError) throw rtError;

            // Check my votes directly
            const { data: myVotesData, error: votesError } = await supabase
                .from('room_votes')
                .select('title_id, rating')
                .eq('room_id', roomId)
                .eq('user_id', user?.id || '');

            const myVoteMap = new Map((myVotesData || []).map(v => [v.title_id, v.rating]));

            const enhanced = (rtData || []).map(rt => ({
                ...rt.titles,
                room_title_id: rt.title_id, // we use title_id from room_titles
                average_rating: rt.average_rating || 0,
                rating_count: rt.rating_count || 0,
                myRating: myVoteMap.get(rt.title_id) || 0
            }));

            setRoomTitles(enhanced);
        } catch (err) {
            console.error('Error fetching room titles:', err);
        } finally {
            setRoomLoading(false);
        }
    };

    // Make sure a title exists in our DB before adding to a room
    const ensureTitleExists = async (titleData) => {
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

    const handleSearch = async (query) => {
        setSearchQuery(query);
        if (!query.trim()) {
            setSearchResults([]);
            return;
        }
        setIsSearching(true);
        try {
            const data = await tmdb.searchTitles(query);
            // Limit to 4 results
            setSearchResults(data.results.slice(0, 4));
            setIsSearchFuzzy(data.isFuzzy || false);
        } catch (error) {
            console.error('Error searching:', error);
            setSearchResults([]);
            setIsSearchFuzzy(false);
        } finally {
            setIsSearching(false);
        }
    };

    const handleSuggestTitle = async (tmdbTitle) => {
        if (!user || !activeRoom) return;
        setSearchQuery('');
        setSearchResults([]);

        try {
            const internalTitleId = await ensureTitleExists(tmdbTitle);

            // Upsert or insert into room_titles
            // Use an RPC or try insert directly (might conflict if someone else added).
            const { error: rtError } = await supabase
                .from('room_titles')
                .insert([{ room_id: activeRoom.id, title_id: internalTitleId, added_by: user.id }]);

            if (rtError && rtError.code !== '23505') { // 23505 is unique violation
                throw rtError;
            }

            await fetchRoomTitles(activeRoom.id);
        } catch (err) {
            console.error('Failed to suggest title:', err);
        }
    };

    const handleRateTitle = async (titleId, rating) => {
        if (!user || !activeRoom) return;

        // Optimistic UI update
        setRoomTitles(prev => prev.map(t => {
            if (t.room_title_id === titleId) {
                return { ...t, myRating: rating };
            }
            return t;
        }));

        try {
            await supabase
                .from('room_votes')
                .upsert(
                    { room_id: activeRoom.id, title_id: titleId, user_id: user.id, rating: rating },
                    { onConflict: 'room_id,title_id,user_id' }
                );
            fetchRoomTitles(activeRoom.id);
        } catch (err) {
            console.error('Rate failed:', err);
            fetchRoomTitles(activeRoom.id);
        }
    };

    const handleRemoveTitle = async (titleId) => {
        if (!user || !activeRoom) return;
        try {
            await supabase
                .from('room_titles')
                .delete()
                .eq('room_id', activeRoom.id)
                .eq('title_id', titleId);
            fetchRoomTitles(activeRoom.id);
        } catch (err) {
            console.error('Failed to remove:', err);
        }
    };

    const handleMarkAsWatched = async (titleId) => {
        if (!user || !activeRoom) return;
        try {
            // Personal watched status
            await supabase
                .from('user_titles')
                .upsert({
                    user_id: user.id,
                    title_id: titleId,
                    status: 'watched'
                }, { onConflict: 'user_id,title_id' });

            // Remove from room list
            await supabase
                .from('room_titles')
                .delete()
                .eq('room_id', activeRoom.id)
                .eq('title_id', titleId);

            fetchRoomTitles(activeRoom.id);
        } catch (err) {
            console.error('Failed to mark as watched:', err);
        }
    };

    const copyInviteCode = () => {
        if (!activeRoom) return;
        navigator.clipboard.writeText(activeRoom.invite_code);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    }

    if (!user) {
        return (
            <div className="flex-1 w-full flex items-center justify-center p-8">
                <div className="text-center space-y-4">
                    <Users className="w-16 h-16 text-white/20 mx-auto" />
                    <h2 className="text-2xl font-black text-white">Sign In Required</h2>
                    <p className="text-text-secondary">Please sign in to join or create rooms.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="flex-1 w-full max-w-[1440px] px-4 py-8 md:px-10 lg:px-16 mx-auto">
            {viewMode === 'list' && (
                <>
                    {isLoading ? (
                        <div className="space-y-10 animate-pulse">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                                <div className="h-10 w-48 bg-white/5 rounded-xl"></div>
                                <div className="grid grid-cols-2 sm:flex items-center gap-3">
                                    <div className="h-12 w-32 bg-white/5 rounded-xl"></div>
                                    <div className="h-12 w-32 bg-white/5 rounded-xl"></div>
                                </div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {[...Array(6)].map((_, i) => (
                                    <div key={`room-skeleton-${i}`} className="bg-surface-dark border border-white/5 rounded-2xl p-6 flex flex-col justify-between aspect-video">
                                        <div className="flex items-start justify-between">
                                            <div className="space-y-2">
                                                <div className="h-6 w-32 bg-white/10 rounded-lg"></div>
                                                <div className="h-4 w-24 bg-white/5 rounded-md"></div>
                                            </div>
                                        </div>
                                        <div className="mt-6 h-4 w-32 bg-white/5 rounded-md"></div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ) : rooms.length > 0 ? (
                        <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                                <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight italic uppercase">Your Rooms</h1>
                                <div className="grid grid-cols-2 sm:flex items-center gap-3">
                                    <button onClick={() => { setShowJoinMenu(true); setShowCreateMenu(false) }} className="px-4 sm:px-6 py-3 rounded-xl bg-surface-hover hover:bg-white/10 text-white font-bold transition-all border border-white/5 text-sm sm:text-base">
                                        Join Code
                                    </button>
                                    <button onClick={() => { setShowCreateMenu(true); setShowJoinMenu(false) }} className="px-4 sm:px-6 py-3 rounded-xl bg-primary hover:bg-primary-dark text-white font-black transition-all shadow-lg flex items-center justify-center gap-2 text-sm sm:text-base">
                                        <Plus className="w-4 h-4" /> New Room
                                    </button>
                                </div>
                            </div>

                            {/* Create / Join Modals/Drop-downs */}
                            {showCreateMenu && (
                                <form onSubmit={handleCreateRoom} className="bg-surface-dark border border-white/10 rounded-2xl p-6 flex items-center gap-4 animate-in slide-in-from-top-2">
                                    <input
                                        type="text"
                                        placeholder="Enter New Room Name..."
                                        value={newRoomName}
                                        onChange={e => setNewRoomName(e.target.value)}
                                        className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-all"
                                        autoFocus
                                        required
                                        maxLength={40}
                                    />
                                    <button disabled={actionLoading} type="submit" className="bg-primary hover:bg-primary-dark text-white font-bold px-6 py-3 rounded-xl transition-all disabled:opacity-50">
                                        {actionLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Create'}
                                    </button>
                                    <button type="button" onClick={() => setShowCreateMenu(false)} className="p-3 text-text-secondary hover:text-white transition-colors">
                                        <X className="w-5 h-5" />
                                    </button>
                                </form>
                            )}

                            {showJoinMenu && (
                                <form onSubmit={handleJoinRoom} className="bg-surface-dark border border-white/10 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center gap-4 animate-in slide-in-from-top-2">
                                    <input
                                        type="text"
                                        placeholder="Enter 6-Character Invite Code..."
                                        value={joinCode}
                                        onChange={e => setJoinCode(e.target.value.toUpperCase())}
                                        className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white uppercase tracking-widest font-mono focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-all"
                                        autoFocus
                                        required
                                        maxLength={6}
                                    />
                                    <button disabled={actionLoading} type="submit" className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-6 py-3 rounded-xl transition-all disabled:opacity-50">
                                        {actionLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Join Room'}
                                    </button>
                                    <button type="button" onClick={() => setShowJoinMenu(false)} className="p-3 text-text-secondary hover:text-white transition-colors">
                                        <X className="w-5 h-5" />
                                    </button>
                                </form>
                            )}

                            {/* Rooms Grid */}
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {rooms.map(room => (
                                    <div
                                        key={room.id}
                                        onClick={() => openRoom(room)}
                                        className="group cursor-pointer bg-surface-dark border border-white/5 hover:border-primary/50 rounded-2xl p-6 flex flex-col justify-between aspect-video transition-all duration-300 hover:shadow-2xl hover:-translate-y-1 relative overflow-hidden"
                                    >
                                        <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl group-hover:bg-primary/20 transition-all"></div>
                                        <div className="relative z-10 flex items-start justify-between">
                                            <div className="space-y-1">
                                                <h3 className="text-xl font-bold text-white group-hover:text-primary transition-colors">{room.name}</h3>
                                                <div className="flex items-center gap-2 text-xs font-medium text-text-secondary uppercase tracking-wider">
                                                    <Users className="w-3.5 h-3.5" />
                                                    <span>Code: <span className="text-white font-mono">{room.invite_code}</span></span>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <button
                                                    onClick={(e) => handleLeaveRoom(e, room)}
                                                    className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-white/50 hover:bg-red-500/20 hover:text-red-500 transition-all opacity-0 group-hover:opacity-100 border border-transparent hover:border-red-500/30"
                                                    title={room.owner_id === user.id ? "Delete Room" : "Leave Room"}
                                                >
                                                    <LogOut className="w-4 h-4" />
                                                </button>
                                                <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-all">
                                                    <Play className="w-4 h-4 ml-1" />
                                                </div>
                                            </div>
                                        </div>
                                        <div className="relative z-10 mt-6 text-sm text-text-secondary">
                                            Created {new Date(room.created_at).toLocaleDateString()}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-8 animate-in fade-in zoom-in duration-700">
                            <div className="relative">
                                <div className="absolute inset-0 bg-primary/20 blur-[100px] rounded-full"></div>
                                <div className="relative h-32 w-32 rounded-[40px] bg-linear-to-br from-primary to-primary-dark flex items-center justify-center shadow-2xl shadow-primary/20">
                                    <Users className="w-16 h-16 text-white" />
                                </div>
                                <div className="absolute -top-2 -right-2 h-10 w-10 rounded-full bg-background-dark border-4 border-background-dark flex items-center justify-center">
                                    <div className="h-full w-full rounded-full bg-primary animate-ping opacity-20"></div>
                                    <Sparkles className="absolute w-4 h-4 text-primary fill-primary" />
                                </div>
                            </div>

                            <div className="text-center space-y-4 max-w-lg">
                                <h1 className="text-4xl font-black text-white tracking-tight">Watching is better together</h1>
                                <p className="text-lg text-text-secondary font-medium leading-relaxed">
                                    Create a room to invite friends, vote on what to watch, and sync your movie nights in real-time.
                                </p>
                            </div>

                            <div className="flex flex-col sm:flex-row gap-4 w-full max-w-md">
                                <button onClick={() => { setShowCreateMenu(!showCreateMenu); setShowJoinMenu(false) }} className="flex-1 flex items-center justify-center gap-2 rounded-2xl bg-primary px-8 py-5 text-lg font-black text-white shadow-xl shadow-primary/25 transition-all hover:bg-primary-dark hover:scale-[1.02] active:scale-[0.98]">
                                    <Plus className="w-5 h-5" />
                                    {showCreateMenu ? 'Cancel' : 'Create Room'}
                                </button>
                                <button onClick={() => { setShowJoinMenu(!showJoinMenu); setShowCreateMenu(false) }} className="flex-1 flex items-center justify-center gap-2 rounded-2xl bg-surface-hover px-8 py-5 text-lg font-black text-white border border-white/5 transition-all hover:bg-surface-hover/80 hover:scale-[1.02] active:scale-[0.98]">
                                    <MessageSquare className="w-5 h-5 text-text-secondary" />
                                    {showJoinMenu ? 'Cancel' : 'Join Room'}
                                </button>
                            </div>

                            {/* Create Room Form (Empty state) */}
                            {showCreateMenu && (
                                <form onSubmit={handleCreateRoom} className="w-full max-w-md bg-surface-dark border border-white/10 rounded-2xl p-6 flex flex-col gap-4 animate-in slide-in-from-top-2 mt-4">
                                    <input
                                        type="text"
                                        placeholder="Room Name..."
                                        value={newRoomName}
                                        onChange={e => setNewRoomName(e.target.value)}
                                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-4 text-white focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-all text-center"
                                        autoFocus
                                        required
                                        maxLength={40}
                                    />
                                    <button disabled={actionLoading} type="submit" className="w-full bg-primary hover:bg-primary-dark text-white font-bold py-4 rounded-xl transition-all disabled:opacity-50">
                                        {actionLoading ? <Loader2 className="w-6 h-6 animate-spin mx-auto" /> : 'Start Room'}
                                    </button>
                                </form>
                            )}

                            {/* Join Room Form (Empty state) */}
                            {showJoinMenu && (
                                <form onSubmit={handleJoinRoom} className="w-full max-w-md bg-surface-dark border border-white/10 rounded-2xl p-6 flex flex-col gap-4 animate-in slide-in-from-top-2 mt-4">
                                    <input
                                        type="text"
                                        placeholder="6-Letter Code..."
                                        value={joinCode}
                                        onChange={e => setJoinCode(e.target.value.toUpperCase())}
                                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-4 text-white uppercase tracking-[0.5em] font-mono focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-all text-center placeholder:tracking-normal font-bold"
                                        autoFocus
                                        required
                                        maxLength={6}
                                    />
                                    <button disabled={actionLoading} type="submit" className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-4 rounded-xl transition-all disabled:opacity-50">
                                        {actionLoading ? <Loader2 className="w-6 h-6 animate-spin mx-auto" /> : 'Enter Room'}
                                    </button>
                                </form>
                            )}

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 pt-12 border-t border-white/5 w-full">
                                <div className="flex flex-col items-center text-center space-y-2">
                                    <div className="h-10 w-10 rounded-xl bg-white/5 flex items-center justify-center border border-white/10">
                                        <ThumbsUp className="w-5 h-5 text-primary" />
                                    </div>
                                    <h3 className="font-bold text-white text-sm">Collective Voting</h3>
                                    <p className="text-xs text-text-secondary">Can't decide? Let the group vote on the watchlist.</p>
                                </div>
                                <div className="flex flex-col items-center text-center space-y-2">
                                    <div className="h-10 w-10 rounded-xl bg-white/5 flex items-center justify-center border border-white/10">
                                        <LayoutGrid className="w-5 h-5 text-primary" />
                                    </div>
                                    <h3 className="font-bold text-white text-sm">Shared Watchlist</h3>
                                    <p className="text-xs text-text-secondary">Sync your discoveries into one master list.</p>
                                </div>
                                <div className="flex flex-col items-center text-center space-y-2">
                                    <div className="h-10 w-10 rounded-xl bg-white/5 flex items-center justify-center border border-white/10">
                                        <RotateCcw className="w-5 h-5 text-primary" />
                                    </div>
                                    <h3 className="font-bold text-white text-sm">Real-time Sync</h3>
                                    <p className="text-xs text-text-secondary">Everyone stays on the same page, always.</p>
                                </div>
                            </div>
                        </div>
                    )}
                </>
            )}

            {/* Room Detail View */}
            {viewMode === 'room' && activeRoom && (
                <div className="animate-in fade-in slide-in-from-right-8 duration-500 max-w-5xl mx-auto">
                    {/* Header */}
                    <div className="flex items-start justify-between mb-8 pb-8 border-b border-white/5">
                        <div className="flex items-center gap-4">
                            <button
                                onClick={() => { setViewMode('list'); setActiveRoom(null) }}
                                className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center hover:bg-white/10 transition-colors border border-white/10 shrink-0"
                            >
                                <ChevronLeft className="w-5 h-5 text-white" />
                            </button>
                            <div>
                                <h1 className="text-2xl sm:text-3xl font-black text-white italic uppercase tracking-tighter truncate">{activeRoom.name}</h1>
                                <div className="flex flex-col xs:flex-row xs:items-center gap-3 xs:gap-6 mt-3">
                                    <div className="flex items-center gap-2 text-text-secondary text-xs sm:text-sm font-medium">
                                        <Users className="w-4 h-4" />
                                        <span>Room code: </span>
                                        <button
                                            onClick={copyInviteCode}
                                            className="inline-flex items-center gap-1.5 bg-white/5 hover:bg-white/10 px-2 py-0.5 rounded text-white font-mono transition-colors"
                                        >
                                            <span className="tracking-widest font-bold">{activeRoom.invite_code}</span>
                                            {copied ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                                        </button>
                                    </div>
                                    {activeRoomMembers.length > 0 && (
                                        <div className="flex items-center">
                                            <div className="flex -space-x-2 mr-3">
                                                {activeRoomMembers.slice(0, 4).map((member) => (
                                                    <div
                                                        key={member.user_id}
                                                        className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border-2 border-surface-dark bg-white/10 overflow-hidden relative shrink-0"
                                                        title={member.profiles?.name || 'User'}
                                                    >
                                                        {member.profiles?.avatar_url ? (
                                                            <img src={member.profiles.avatar_url} alt="avatar" className="w-full h-full object-cover" />
                                                        ) : (
                                                            <div className="w-full h-full flex items-center justify-center bg-primary text-white text-[9px] sm:text-[10px] font-bold">
                                                                {(member.profiles?.name || 'U')[0].toUpperCase()}
                                                            </div>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                            {activeRoomMembers.length > 4 && (
                                                <div className="text-[10px] sm:text-xs text-text-secondary font-medium">+{activeRoomMembers.length - 4}</div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                        <button
                            onClick={(e) => handleLeaveRoom(e, activeRoom)}
                            className="p-3 sm:px-4 sm:py-2 rounded-xl bg-white/5 text-text-secondary hover:bg-red-500/20 hover:text-red-500 transition-all text-xs sm:text-sm font-bold border border-white/5 hover:border-red-500/30 shrink-0"
                        >
                            <LogOut className="w-4 h-4" />
                            <span className="hidden sm:inline ml-2">{activeRoom.owner_id === user.id ? "Delete" : "Leave"}</span>
                        </button>
                    </div>

                    {/* Room Search / Suggest Bar */}
                    <div className="relative z-20 mb-10 w-full max-w-xl mx-auto">
                        <div className="relative group w-full px-2">
                            <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-white/40 w-5 h-5 group-focus-within:text-primary transition-colors" />
                            <input
                                value={searchQuery}
                                onChange={(e) => handleSearch(e.target.value)}
                                className="w-full rounded-2xl bg-surface-dark border border-white/10 py-3.5 pl-12 pr-12 text-sm sm:text-base font-medium text-white placeholder-white/40 focus:border-primary focus:bg-white/5 focus:outline-none focus:ring-1 focus:ring-primary transition-all shadow-xl"
                                placeholder="Suggest a movie or show..."
                                type="text"
                            />
                            {isSearching && (
                                <div className="absolute right-6 top-1/2 -translate-y-1/2">
                                    <Loader2 className="w-5 h-5 text-primary animate-spin" />
                                </div>
                            )}
                        </div>
                        {/* Suggestion Dropdown */}
                        {searchQuery && searchResults.length > 0 && !isSearching && (
                            <div className="absolute top-full left-0 right-0 mt-2 bg-surface-dark/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl overflow-hidden">
                                {isSearchFuzzy && (
                                    <div className="px-4 py-2 text-[10px] font-black uppercase tracking-widest text-primary/70 bg-primary/5 flex items-center gap-2 border-b border-white/5">
                                        <Sparkles className="w-3.5 h-3.5" />
                                        <span>Did you mean?</span>
                                    </div>
                                )}
                                {searchResults.map((item) => (
                                    <div
                                        key={item.id}
                                        onClick={() => handleSuggestTitle(item)}
                                        className="flex items-center justify-between p-3 hover:bg-white/5 border-b border-white/5 last:border-0 transition-colors cursor-pointer group"
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-14 shrink-0 rounded overflow-hidden bg-white/5 flex items-center justify-center">
                                                {item.poster_path || item.profile_path ? (
                                                    <img src={`https://image.tmdb.org/t/p/w92${item.poster_path || item.profile_path}`} alt={item.title || item.name} className="w-full h-full object-cover" />
                                                ) : <Film className="w-4 h-4 text-white/30" />}
                                            </div>
                                            <div>
                                                <h4 className="text-sm font-bold text-white group-hover:text-primary">{item.title || item.name}</h4>
                                                <div className="text-xs text-text-secondary uppercase tracking-wider mt-0.5">{item.media_type} {(item.release_date || item.first_air_date || '').substring(0, 4)}</div>
                                            </div>
                                        </div>
                                        <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/20 text-primary opacity-0 group-hover:opacity-100 transition-all font-bold text-xs uppercase hover:bg-primary hover:text-white">
                                            <Plus className="w-3.5 h-3.5" /> Suggest
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Leaderboard / Suggestions */}
                    <div className="space-y-4">
                        <h2 className="text-xl font-bold italic uppercase flex items-center gap-2 mb-6">
                            <Sparkles className="w-5 h-5 text-primary" /> Group Suggestions
                        </h2>

                        {roomLoading ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {[...Array(6)].map((_, i) => (
                                    <div key={`title-skeleton-${i}`} className="bg-surface-dark border border-white/5 rounded-2xl p-4 flex gap-4 animate-pulse">
                                        <div className="w-16 h-24 sm:w-20 sm:h-28 shrink-0 rounded-xl bg-white/5"></div>
                                        <div className="flex-1 flex flex-col justify-between py-1 min-w-0">
                                            <div>
                                                <div className="h-5 w-3/4 bg-white/10 rounded-md"></div>
                                                <div className="mt-2 h-3 w-1/3 bg-white/5 rounded-sm"></div>
                                            </div>
                                            <div className="flex items-center gap-3 mt-auto">
                                                <div className="h-6 w-24 bg-white/5 rounded-md"></div>
                                                <div className="h-6 w-12 bg-white/5 rounded-md"></div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : roomTitles.length > 0 ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {roomTitles.map((title, index) => (
                                    <div key={title.id} className="bg-surface-dark border border-white/5 rounded-2xl p-4 flex gap-4 transition-all hover:bg-surface-hover hover:border-white/10 group">
                                        <div className="w-16 h-24 sm:w-20 sm:h-28 shrink-0 rounded-xl overflow-hidden bg-black/50 shadow-lg relative cursor-pointer" onClick={(e) => {
                                            if (e.altKey && user?.email === 'krishdeshmukh19@gmail.com') {
                                                const itemName = title.title;
                                                if (itemName) {
                                                    window.open(`https://moviebox.ph/web/searchResult?keyword=${encodeURIComponent(itemName)}`, '_blank');
                                                }
                                                return;
                                            }
                                            openModal({ ...title, id: title.tmdb_id, media_type: title.type });
                                        }}>
                                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity z-10">
                                                <ExternalLink className="w-6 h-6 text-white drop-shadow-lg" />
                                            </div>
                                            <img src={title.poster_url} alt={title.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                                        </div>

                                        <div className="flex-1 flex flex-col justify-between py-1 min-w-0">
                                            <div>
                                                <div className="flex items-start justify-between gap-2">
                                                    <h3 className="font-bold text-lg text-white leading-tight truncate cursor-pointer hover:text-primary" onClick={(e) => {
                                                        if (e.altKey && user?.email === 'krishdeshmukh19@gmail.com') {
                                                            const itemName = title.title;
                                                            if (itemName) {
                                                                window.open(`https://moviebox.ph/web/searchResult?keyword=${encodeURIComponent(itemName)}`, '_blank');
                                                            }
                                                            return;
                                                        }
                                                        openModal({ ...title, id: title.tmdb_id, media_type: title.type });
                                                    }}>
                                                        {title.title}
                                                    </h3>
                                                    {index === 0 && title.average_rating > 0 && (
                                                        <span className="shrink-0 bg-amber-500/20 text-amber-500 text-[10px] font-black uppercase px-2 py-0.5 rounded border border-amber-500/20">
                                                            Rank #1
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="text-xs font-medium text-text-secondary mt-1 uppercase tracking-widest">{title.year} • {title.type}</div>
                                            </div>

                                            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mt-auto gap-4">
                                                <div className="flex items-center gap-3 sm:gap-4 overflow-x-auto scrollbar-none w-full sm:w-auto pb-1 sm:pb-0">
                                                    <div className="flex items-center">
                                                        {[1, 2, 3, 4, 5].map(star => (
                                                            <button
                                                                key={star}
                                                                onClick={() => handleRateTitle(title.room_title_id, star)}
                                                                className={`p-1 transition-all active:scale-150 ${star <= title.myRating ? 'text-amber-500' : 'text-white/20 hover:text-amber-500/50'}`}
                                                            >
                                                                <Star className={`w-5 h-5 sm:w-5 sm:h-5 ${star <= title.myRating ? 'fill-amber-500' : ''}`} />
                                                            </button>
                                                        ))}
                                                    </div>
                                                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-dark border border-white/10 text-sm font-bold text-white">
                                                        <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                                                        {title.average_rating > 0 ? title.average_rating : '-'}
                                                        <span className="text-xs text-text-secondary font-medium">({title.rating_count})</span>
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <button
                                                        onClick={() => handleMarkAsWatched(title.room_title_id)}
                                                        className="w-8 h-8 rounded-full flex items-center justify-center text-white/30 hover:bg-green-500/10 hover:text-green-500 transition-colors"
                                                        title="Mark as watched & remove"
                                                    >
                                                        <Check className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        onClick={() => handleRemoveTitle(title.room_title_id)}
                                                        className="w-8 h-8 rounded-full flex items-center justify-center text-white/30 hover:bg-red-500/10 hover:text-red-500 transition-colors"
                                                        title="Remove from room"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-16 border border-dashed border-white/10 rounded-3xl bg-surface-dark/50">
                                <div className="h-16 w-16 mx-auto bg-white/5 rounded-full flex items-center justify-center mb-4">
                                    <Search className="w-8 h-8 text-white/20" />
                                </div>
                                <h3 className="text-xl font-bold text-white mb-2">No Suggestions Yet</h3>
                                <p className="text-text-secondary max-w-sm mx-auto">Use the search bar above to kick things off and suggest a movie for the room!</p>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
