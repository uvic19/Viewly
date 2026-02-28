import React, { useState, useEffect, useRef } from 'react';
import { X, Dices, Loader2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { useModal } from '../../context/ModalContext';

export default function MovieRouletteModal({ isOpen, onClose }) {
    const { user } = useAuth();
    const { openModal } = useModal();
    const [isLoading, setIsLoading] = useState(true);
    const [titles, setTitles] = useState([]);
    const [error, setError] = useState(null);

    const [availableLists, setAvailableLists] = useState([
        { id: 'plan_to_watch', name: 'Watchlist', type: 'default' },
        { id: 'watched', name: 'Watched', type: 'default' },
        { id: 'favorite', name: 'Favorites', type: 'default' }
    ]);
    const [selectedListId, setSelectedListId] = useState('plan_to_watch');
    const [selectedListType, setSelectedListType] = useState('default');

    useEffect(() => {
        if (!isOpen || !user) {
            setTitles([]);
            setError(null);
            return;
        }

        const fetchLists = async () => {
            const { data } = await supabase.from('custom_lists').select('id, name').eq('user_id', user.id);
            if (data) {
                const customListsMapped = data.map(l => ({ ...l, type: 'custom' }));
                setAvailableLists([
                    { id: 'plan_to_watch', name: 'Watchlist', type: 'default' },
                    { id: 'watched', name: 'Watched', type: 'default' },
                    { id: 'favorite', name: 'Favorites', type: 'default' },
                    ...customListsMapped
                ]);
            }
        };
        fetchLists();
    }, [isOpen, user]);

    useEffect(() => {
        if (!isOpen || !user) return;

        const fetchRouletteTitles = async () => {
            setIsLoading(true);
            setError(null);
            try {
                // Fetch 20 random items, ordered via our weighted RPC
                const { data, error } = await supabase.rpc('get_roulette_titles', {
                    p_user_id: user.id,
                    p_list_id: selectedListId,
                    p_list_type: selectedListType,
                    p_limit: 20
                });

                if (error) throw error;

                if (!data || data.length < 3) {
                    setError(`You need at least 3 items in this list to play Random Movie.`);
                    setTitles([]);
                } else {
                    setTitles(data);
                }
            } catch (err) {
                console.error("Failed to load roulette titles:", err);
                setError("Failed to load movies. Please try again.");
            } finally {
                setIsLoading(false);
            }
        };

        fetchRouletteTitles();
    }, [isOpen, user, selectedListId, selectedListType]);

    const handlePick = () => {
        if (titles.length === 0) return;

        // Randomly pick one from the valid pool (which is already randomized by backend, but we do it again just to be safe across multiple clicks)
        const winner = titles[Math.floor(Math.random() * titles.length)];

        onClose();
        openModal({ ...winner, id: winner.tmdb_id, media_type: winner.type });
    };

    if (!isOpen) return null;

    // Let's shift it so that index `stopIndex` visually sits right in the middle
    // Translating left by: (stopIndex * 208) - (modalWidth / 2) + (cardWidth / 2)
    // Approximate translation offset logic in CSS below via a hardcoded or calculated max transform
    const itemWidth = 208;

    return (
        <div className="fixed inset-0 z-400 flex items-center justify-center p-4 bg-black/95">
            <div className="absolute inset-0" onClick={onClose}></div>

            <div className="relative w-full max-w-xl bg-surface-dark rounded-3xl shadow-2xl border border-white/10 flex flex-col items-center overflow-hidden animate-in fade-in zoom-in-95 duration-300 p-8">
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 z-50 p-2.5 rounded-full bg-white/5 text-white hover:bg-white/10 transition-all border border-white/10"
                >
                    <X className="w-5 h-5" />
                </button>

                <div className="text-center space-y-4 mb-6 relative z-10 w-full">
                    <div className="mx-auto w-16 h-16 rounded-2xl bg-primary/20 flex items-center justify-center mb-4 ring-2 ring-primary/50 shadow-[0_0_30px_rgba(var(--color-primary-rgb),0.3)]">
                        <Dices className="w-8 h-8 text-primary" />
                    </div>
                    <h2 className="text-3xl md:text-5xl font-black text-white tracking-tight">Random Movie</h2>
                    <p className="text-text-secondary font-medium text-lg">
                        Can't decide what to watch? Let the weighted algorithm pick.
                    </p>

                    <div className="flex justify-center mt-6">
                        <select
                            value={selectedListId}
                            onChange={(e) => {
                                const selected = availableLists.find(l => l.id === e.target.value);
                                if (selected) {
                                    setSelectedListId(selected.id);
                                    setSelectedListType(selected.type);
                                }
                            }}
                            className="bg-surface-hover border border-white/10 text-white font-medium text-sm rounded-xl focus:outline-none focus:border-primary/50 focus:bg-white/5 transition-all block px-4 py-2 cursor-pointer disabled:opacity-50"
                        >
                            {availableLists.map(list => (
                                <option key={list.id} value={list.id} className="bg-surface-dark text-white">{list.name}</option>
                            ))}
                        </select>
                    </div>
                </div>

                {isLoading ? (
                    <div className="h-32 flex items-center justify-center animate-pulse gap-6">
                        <div className="w-12 h-12 bg-white/10 rounded-xl"></div>
                        <div className="space-y-3">
                            <div className="h-4 w-32 bg-white/10 rounded-md"></div>
                            <div className="h-3 w-24 bg-white/5 rounded-md"></div>
                        </div>
                    </div>
                ) : error ? (
                    <div className="py-6 flex flex-col items-center justify-center text-center">
                        <p className="text-white text-base font-bold mb-2">{error}</p>
                    </div>
                ) : null}

                {!isLoading && !error && (
                    <button
                        onClick={handlePick}
                        className="mt-6 px-12 py-5 rounded-2xl bg-primary text-white font-black text-xl hover:bg-primary-dark transition-all shadow-xl hover:shadow-primary/30 hover:scale-[1.02] active:scale-95 flex items-center gap-3 w-full justify-center"
                    >
                        <Dices className="w-6 h-6" />
                        Pick Random Movie
                    </button>
                )}
            </div>
        </div>
    );
}
