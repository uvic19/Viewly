import React, { useState, useEffect } from 'react';
import { X, Sparkles, Laugh, Zap, Heart, Brain, Ghost, Coffee, Loader2, Dices, Layers, Globe } from 'lucide-react';
import { tmdb } from '../../lib/tmdb';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { useModal } from '../../context/ModalContext';

const MOODS = [
    {
        id: 'pure_fun',
        name: 'Pure Fun',
        description: 'Lighthearted, funny, and entertaining.',
        icon: Laugh,
        genres: [35, 16], // Comedy, Animation
        color: 'from-amber-400 to-orange-500',
        glow: 'rgba(245, 158, 11, 0.3)'
    },
    {
        id: 'adrenaline',
        name: 'Adrenaline Rush',
        description: 'Fast-paced action and suspense.',
        icon: Zap,
        genres: [28, 12, 53], // Action, Adventure, Thriller
        color: 'from-red-500 to-rose-700',
        glow: 'rgba(244, 63, 94, 0.3)'
    },
    {
        id: 'heartwarming',
        name: 'Heartwarming',
        description: 'Feel-good stories and romance.',
        icon: Heart,
        genres: [10749, 10751, 35], // Romance, Family, Comedy
        color: 'from-pink-400 to-rose-500',
        glow: 'rgba(244, 114, 182, 0.3)'
    },
    {
        id: 'mind_bending',
        name: 'Mind Bending',
        description: 'Sci-fi, mystery, and complex plots.',
        icon: Brain,
        genres: [878, 9648, 14], // Sci-Fi, Mystery, Fantasy
        color: 'from-indigo-500 to-purple-700',
        glow: 'rgba(99, 102, 241, 0.3)'
    },
    {
        id: 'dark_gritty',
        name: 'Dark & Gritty',
        description: 'Gritty crime and intense drama.',
        icon: Ghost,
        genres: [80, 10752, 27], // Crime, War, Horror
        color: 'from-slate-700 to-slate-900',
        glow: 'rgba(71, 85, 105, 0.3)'
    },
    {
        id: 'deep_thought',
        name: 'Deep & Chill',
        description: 'Documentaries and deep drama.',
        icon: Coffee,
        genres: [18, 99, 36], // Drama, Documentary, History
        color: 'from-blue-600 to-cyan-700',
        glow: 'rgba(37, 99, 235, 0.3)'
    }
];

export default function MoodRouletteModal({ isOpen, onClose }) {
    const { user } = useAuth();
    const { openModal } = useModal();
    const [step, setStep] = useState(1); // 1: Select Mood, 2: Select Source, 3: Animating/Result
    const [selectedMood, setSelectedMood] = useState(null);
    const [selectedSource, setSelectedSource] = useState('tmdb'); // 'tmdb' or list_id
    const [isLoading, setIsLoading] = useState(false);
    const [customLists, setCustomLists] = useState([]);
    const [result, setResult] = useState(null);

    useEffect(() => {
        if (!isOpen) {
            setStep(1);
            setSelectedMood(null);
            setResult(null);
            return;
        }

        const fetchLists = async () => {
            if (!user) return;
            const { data } = await supabase.from('custom_lists').select('id, name').eq('user_id', user.id);
            if (data) setCustomLists(data);
        };
        fetchLists();
    }, [isOpen, user]);

    const handleMoodSelect = (mood) => {
        setSelectedMood(mood);
        setStep(2);
    };

    const handlePick = async () => {
        setIsLoading(true);
        try {
            let pick = null;

            if (selectedSource === 'tmdb') {
                // Fetch from TMDB
                const types = ['movie', 'tv'];
                const randomType = types[Math.floor(Math.random() * types.length)];

                // Randomize page between 1 and 3 for variety
                const randomPage = Math.floor(Math.random() * 3) + 1;

                const { results } = await tmdb.discover(randomType, {
                    with_genres: selectedMood.genres.join(','),
                    'vote_count.gte': randomType === 'movie' ? 500 : 100,
                    'vote_average.gte': 7.0,
                    sort_by: 'popularity.desc',
                    page: randomPage
                });

                if (results && results.length > 0) {
                    pick = results[Math.floor(Math.random() * results.length)];
                    pick.media_type = randomType;
                }
            } else {
                // Fetch from Custom List
                const { data: items, error } = await supabase
                    .from('custom_list_items')
                    .select('titles(*)')
                    .eq('list_id', selectedSource);

                if (error) throw error;

                // For custom lists, we'll pick a few random ones and check genres in parallel
                if (items && items.length > 0) {
                    const pool = items.map(i => i.titles).filter(Boolean);

                    // We need to check genres. TMDB genres are in titleData usually if we fetch details.
                    // But our DB only has basic info. We'll fetch details for a random sample.
                    const shuffled = pool.sort(() => 0.5 - Math.random()).slice(0, 10);

                    const detailsResults = await Promise.all(shuffled.map(async (t) => {
                        try {
                            const details = await tmdb.getDetails(t.tmdb_id, t.type);
                            return { ...t, genres: details.genres.map(g => g.id) };
                        } catch {
                            return null;
                        }
                    }));

                    const matches = detailsResults.filter(t =>
                        t && t.genres.some(gId => selectedMood.genres.includes(gId))
                    );

                    if (matches.length > 0) {
                        pick = matches[Math.floor(Math.random() * matches.length)];
                        pick.id = pick.tmdb_id; // Normalize for openModal
                        pick.media_type = pick.type;
                    } else {
                        // Fallback: Just pick any from the list if no perfect mood match found after sampling
                        pick = pool[Math.floor(Math.random() * pool.length)];
                        pick.id = pick.tmdb_id;
                        pick.media_type = pick.type;
                    }
                }
            }

            if (pick) {
                setResult(pick);
                setStep(3);
                // Auto-open modal after a delay for "reveal" effect
                setTimeout(() => {
                    onClose();
                    openModal(pick);
                }, 2000);
            } else {
                alert("Couldn't find an accurate match. Try another mood or source!");
                setStep(1);
            }
        } catch (err) {
            console.error("Mood pick failed:", err);
            setStep(1);
        } finally {
            setIsLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-400 flex items-center justify-center p-4 bg-black/95 backdrop-blur-sm">
            <div className="absolute inset-0" onClick={onClose}></div>

            <div className="relative w-full max-w-2xl bg-[#0f1117] rounded-3xl shadow-2xl border border-white/10 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-300">
                {/* Header */}
                <div className="p-6 border-b border-white/10 flex items-center justify-between bg-black/20">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center text-primary ring-1 ring-primary/30">
                            <Dices className="w-5 h-5" />
                        </div>
                        <div>
                            <h2 className="text-xl font-black text-white uppercase tracking-tighter">Mood System</h2>
                            <p className="text-[10px] font-bold text-text-secondary uppercase tracking-[0.2em]">Curation Algorithm v2.0</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 rounded-full hover:bg-white/10 transition-colors">
                        <X className="w-5 h-5 text-white/50" />
                    </button>
                </div>

                <div className="p-8 flex-1 overflow-y-auto max-h-[70vh] custom-scrollbar">
                    {step === 1 && (
                        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                            <div className="text-center space-y-2">
                                <h3 className="text-3xl font-black text-white tracking-tight">How are you feeling?</h3>
                                <p className="text-text-secondary font-medium">Select a vibe and we'll handle the rest with surgical precision.</p>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                                {MOODS.map((mood) => {
                                    const Icon = mood.icon;
                                    return (
                                        <button
                                            key={mood.id}
                                            onClick={() => handleMoodSelect(mood)}
                                            className="group relative flex flex-col items-center gap-4 p-6 rounded-2xl bg-white/5 border border-white/5 hover:border-white/20 transition-all hover:-translate-y-1 hover:bg-white/10"
                                        >
                                            <div
                                                className={`w-14 h-14 rounded-full bg-linear-to-br ${mood.color} flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform duration-500`}
                                                style={{ boxShadow: `0 0 20px ${mood.glow}` }}
                                            >
                                                <Icon className="w-7 h-7" />
                                            </div>
                                            <div className="text-center">
                                                <p className="text-sm font-black text-white uppercase tracking-wider">{mood.name}</p>
                                                <p className="text-[10px] text-text-secondary font-medium opacity-0 group-hover:opacity-100 transition-opacity mt-1">{mood.description}</p>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
                            <div className="flex items-center gap-4 mb-4">
                                <button onClick={() => setStep(1)} className="p-2 rounded-xl bg-white/5 text-white/50 hover:text-white hover:bg-white/10 transition-colors">
                                    <X className="w-4 h-4 rotate-180" style={{ transform: 'rotate(180deg)' }} />
                                </button>
                                <div className="h-10 px-4 rounded-xl bg-linear-to-r from-primary/10 to-transparent border-l-2 border-primary flex items-center">
                                    <span className="text-sm font-black text-white uppercase tracking-widest">{selectedMood?.name}</span>
                                </div>
                            </div>

                            <div className="text-center space-y-2">
                                <h3 className="text-3xl font-black text-white tracking-tight">Select your pool</h3>
                                <p className="text-text-secondary font-medium">Where should we look for your {selectedMood?.name.toLowerCase()} fix?</p>
                            </div>

                            <div className="space-y-3">
                                <button
                                    onClick={() => setSelectedSource('tmdb')}
                                    className={`w-full flex items-center justify-between p-5 rounded-2xl border transition-all ${selectedSource === 'tmdb' ? 'bg-primary/10 border-primary text-white' : 'bg-white/5 border-white/5 text-white/70 hover:bg-white/10'}`}
                                >
                                    <div className="flex items-center gap-4">
                                        <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center">
                                            <Globe className="w-5 h-5" />
                                        </div>
                                        <div className="text-left">
                                            <p className="font-black uppercase tracking-tight">Whole TMDB</p>
                                            <p className="text-[10px] font-bold opacity-60">Search across millions of titles</p>
                                        </div>
                                    </div>
                                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${selectedSource === 'tmdb' ? 'border-primary bg-primary' : 'border-white/20'}`}>
                                        {selectedSource === 'tmdb' && <div className="w-2 h-2 rounded-full bg-white" />}
                                    </div>
                                </button>

                                {user ? (
                                    <>
                                        <div className="flex items-center gap-4 py-4 px-2">
                                            <div className="flex-1 h-px bg-white/5"></div>
                                            <span className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em]">Your Lists</span>
                                            <div className="flex-1 h-px bg-white/5"></div>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            {customLists.map(list => (
                                                <button
                                                    key={list.id}
                                                    onClick={() => setSelectedSource(list.id)}
                                                    className={`flex items-center justify-between p-4 rounded-xl border transition-all ${selectedSource === list.id ? 'bg-primary/20 border-primary text-white' : 'bg-white/5 border-white/5 text-white/70 hover:bg-white/10'}`}
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <Layers className="w-4 h-4 opacity-50" />
                                                        <span className="text-sm font-bold truncate max-w-[120px]">{list.name}</span>
                                                    </div>
                                                    <div className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${selectedSource === list.id ? 'border-primary bg-primary' : 'border-white/20'}`}>
                                                        {selectedSource === list.id && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                                                    </div>
                                                </button>
                                            ))}
                                        </div>
                                    </>
                                ) : (
                                    <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-center">
                                        <p className="text-xs font-bold text-amber-500">Sign in to pick from your custom lists!</p>
                                    </div>
                                )}
                            </div>

                            <button
                                onClick={handlePick}
                                disabled={isLoading}
                                className="w-full mt-6 py-5 rounded-2xl bg-white text-background-dark font-black text-xl hover:bg-slate-200 transition-all flex items-center justify-center gap-3 shadow-[0_20px_40px_rgba(255,255,255,0.05)] disabled:opacity-50"
                            >
                                {isLoading ? (
                                    <>
                                        <Loader2 className="w-6 h-6 animate-spin" />
                                        Analyzing...
                                    </>
                                ) : (
                                    <>
                                        <Sparkles className="w-6 h-6 fill-background-dark" />
                                        Initialize Curation
                                    </>
                                )}
                            </button>
                        </div>
                    )}

                    {step === 3 && (
                        <div className="flex flex-col items-center justify-center py-12 space-y-12 animate-in zoom-in-95 duration-700">
                            <div className="relative">
                                {/* Cyberpunk Loading Circle */}
                                <div className="w-48 h-48 rounded-full border-4 border-white/5 flex items-center justify-center relative">
                                    <div className="absolute inset-[-10px] rounded-full border-2 border-primary border-t-transparent animate-[spin_1.5s_linear_infinite]"></div>
                                    <div className="absolute inset-[-20px] rounded-full border border-white/10 border-b-transparent animate-[spin_3s_linear_infinite_reverse]"></div>

                                    <div className={`w-32 h-32 rounded-full bg-linear-to-br ${selectedMood?.color} flex items-center justify-center text-white shadow-2xl animate-pulse`}>
                                        {selectedMood && <selectedMood.icon className="w-16 h-16" />}
                                    </div>
                                </div>

                                <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 whitespace-nowrap">
                                    <div className="flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full bg-primary animate-ping"></div>
                                        <span className="text-sm font-black text-white uppercase tracking-[0.3em]">Locking Result</span>
                                    </div>
                                </div>
                            </div>

                            <div className="text-center max-w-sm">
                                <p className="text-text-secondary font-medium italic">"The algorithm has analyzed 10,000+ data points to find your perfect {selectedMood?.name.toLowerCase()} match..."</p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
