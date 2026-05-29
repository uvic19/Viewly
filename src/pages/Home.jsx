import React, { useState, useEffect, useRef } from 'react'
import { Sparkles, Shuffle, SlidersHorizontal, ArrowRight, Play, RotateCcw, BookmarkCheck, Star, TrendingUp, ThumbsUp, MessageCircle, Film, Clapperboard, Flame, ChevronLeft, ChevronRight, Check, BookOpen, Dices } from 'lucide-react'
import JudgeByParaModal from '../components/shared/JudgeByParaModal'
import MovieRouletteModal from '../components/shared/MovieRouletteModal'
import MoodRouletteModal from '../components/shared/MoodRouletteModal'
import TitleCard from '../components/shared/TitleCard'
import { useModal } from '../context/ModalContext'
import { useAuth } from '../context/AuthContext'
import { tmdb, TMDB_IMAGE_SIZES } from '../lib/tmdb'
import { supabase } from '../lib/supabase'
import { isAuthorized } from '../lib/constants'

import { client } from '../lib/sanity'

// Optimized Row Component for reusability and performance
const MovieRow = ({ title, icon: Icon, movies, onOpen, onAdd, onWatched, addingId, subtitle, user }) => {
    const scrollRef = useRef(null);

    if (!movies || movies.length === 0) return null;

    const scroll = (direction) => {
        if (scrollRef.current) {
            const { clientWidth } = scrollRef.current;
            const scrollAmount = direction === 'left' ? -clientWidth + 100 : clientWidth - 100;
            scrollRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
        }
    };

    return (
        <section className="space-y-6 relative group/row py-4">
            <div className="flex items-center justify-between px-6 md:px-10 lg:px-16">
                <div className="flex items-center gap-4">
                    <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white uppercase">{title}</h2>
                    {subtitle && (
                        <span className="rounded-full bg-white/[0.05] border border-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-text-secondary">
                            {subtitle}
                        </span>
                    )}
                </div>
            </div>

            <button
                onClick={() => scroll('left')}
                className="absolute left-4 top-1/2 -translate-y-1/2 z-40 h-14 w-14 items-center justify-center glass-panel rounded-full opacity-0 transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:scale-110 group-hover/row:opacity-100 hidden md:flex active:scale-95 shadow-2xl"
            >
                <ChevronLeft className="w-7 h-7 text-white" strokeWidth={1.5} />
            </button>

            <div
                ref={scrollRef}
                className="flex gap-4 sm:gap-6 overflow-x-auto pb-8 px-6 md:px-10 lg:px-16 snap-x hide-scrollbar"
            >
                {movies.map((movie, idx) => (
                    <div
                        key={`${movie.id || movie._id}-${idx}`}
                        className="min-w-[160px] w-[160px] sm:min-w-[220px] sm:w-[220px] flex-none snap-start"
                    >
                        <TitleCard
                            title={{ 
                                ...movie, 
                                media_type: movie.media_type || (movie.title ? 'movie' : 'tv'),
                                // Map Sanity image if available
                                poster_path: movie.poster ? movie.poster : movie.poster_path 
                            }}
                            onWatched={onWatched}
                        />
                    </div>
                ))}
            </div>

            <button
                onClick={() => scroll('right')}
                className="absolute right-4 top-1/2 -translate-y-1/2 z-40 h-14 w-14 items-center justify-center glass-panel rounded-full opacity-0 transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:scale-110 group-hover/row:opacity-100 hidden md:flex active:scale-95 shadow-2xl"
            >
                <ChevronRight className="w-7 h-7 text-white" strokeWidth={1.5} />
            </button>
        </section>
    );
};

export default function Home() {
    const { openModal, handleAddTitle, addingId, openStreamingModal } = useModal();
    const { user } = useAuth();

    const [isJudgeParaOpen, setIsJudgeParaOpen] = useState(false);
    const [isRouletteOpen, setIsRouletteOpen] = useState(false);
    const [isMoodPickerOpen, setIsMoodPickerOpen] = useState(false);
    const [heroMovie, setHeroMovie] = useState(null);
    const [sanityMovies, setSanityMovies] = useState([]);
    const [lists, setLists] = useState({
        trending: [],
        watchlist: [],
        popular: [],
        topRated: [],
        upcoming: [],
        indianMovies: [],
        indianShows: []
    });
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchHomeData = async () => {
            try {
                // Fetch everything concurrently for maximum speed
                const [trending, popular, topRated, upcoming, indianMovies, indianShows, sanityData] = await Promise.all([
                    tmdb.getTrending(),
                    tmdb.getPopular(),
                    tmdb.getTopRated(),
                    tmdb.getUpcoming(),
                    tmdb.getIndianMovies(),
                    tmdb.getIndianShows(),
                    client.fetch('*[_type == "movie"][0...10]').catch(() => [])
                ]);

                setSanityMovies(sanityData);

                // Set Hero from trending
                if (trending?.length > 0) {
                    const randomPick = trending[Math.floor(Math.random() * Math.min(trending.length, 5))];
                    setHeroMovie(randomPick);
                }

                // Fetch real watchlist if user logged in
                let watchlistData = [];
                if (user) {
                    const { data } = await supabase
                        .from('user_titles')
                        .select('*, titles(*)')
                        .eq('user_id', user.id)
                        .eq('status', 'plan_to_watch')
                        .order('created_at', { ascending: false })
                        .limit(20);

                    watchlistData = (data || []).map(ut => ({
                        ...ut.titles,
                        id: ut.titles.tmdb_id,
                        db_title_id: ut.titles.id,
                        media_type: ut.titles.type
                    }));
                }

                setLists({
                    trending: trending || [],
                    watchlist: watchlistData,
                    popular: popular || [],
                    topRated: topRated || [],
                    upcoming: upcoming || [],
                    indianMovies: indianMovies || [],
                    indianShows: indianShows || []
                });

            } catch (err) {
                console.error('Error fetching home data:', err);
            } finally {
                setIsLoading(false);
            }
        };

        fetchHomeData();
    }, [user]);

    const handleHeroRandomPick = () => {
        const pool = [
            ...lists.trending,
            ...lists.popular,
            ...lists.indianMovies,
            ...lists.indianShows
        ].filter(Boolean); // Clean any nulls just in case

        if (pool.length > 0) {
            const randomMovie = pool[Math.floor(Math.random() * pool.length)];
            openModal({ ...randomMovie, media_type: randomMovie.media_type || (randomMovie.title ? 'movie' : 'tv') });
        }
    };

    const handleMarkAsWatched = async (movie) => {
        if (!user || !movie.db_title_id) return;
        try {
            const { error } = await supabase
                .from('user_titles')
                .upsert({
                    user_id: user.id,
                    title_id: movie.db_title_id,
                    status: 'watched'
                }, { onConflict: 'user_id,title_id' });

            if (error) throw error;

            // Remove from local state
            setLists(prev => ({
                ...prev,
                watchlist: prev.watchlist.filter(m => m.db_title_id !== movie.db_title_id)
            }));
        } catch (err) {
            console.error('Failed to mark as watched:', err);
        }
    };

    return (
        <div className="w-full pb-20 overflow-x-hidden hide-scrollbar">
            <JudgeByParaModal isOpen={isJudgeParaOpen} onClose={() => setIsJudgeParaOpen(false)} />
            <MovieRouletteModal isOpen={isRouletteOpen} onClose={() => setIsRouletteOpen(false)} />
            <MoodRouletteModal isOpen={isMoodPickerOpen} onClose={() => setIsMoodPickerOpen(false)} />

            {/* Hero Section */}
            <div className="w-full relative mb-24">
                <div className="relative overflow-hidden bg-background-dark w-full min-h-[85vh]">
                    {isLoading ? (
                        <div className="absolute inset-0 flex flex-col justify-end px-6 md:px-10 lg:px-16 py-12 md:py-32 bg-background-dark">
                            <div className="animate-pulse flex flex-col gap-6 max-w-2xl w-full">
                                <div className="h-6 w-32 bg-white/5 rounded-full"></div>
                                <div className="h-16 md:h-24 w-full md:w-3/4 bg-white/5 rounded-[2rem]"></div>
                                <div className="space-y-4">
                                    <div className="h-4 w-full bg-white/5 rounded-full"></div>
                                    <div className="h-4 w-5/6 bg-white/5 rounded-full"></div>
                                </div>
                            </div>
                        </div>
                    ) : heroMovie ? (
                        <>
                            <div
                                className="absolute inset-0 bg-cover bg-center transition-opacity duration-1000 scale-[1.02]"
                                style={{ backgroundImage: `url('${tmdb.getImageUrl(heroMovie.backdrop_path, TMDB_IMAGE_SIZES.BACKDROP)}')` }}
                            ></div>
                            <div className="absolute inset-0 bg-gradient-to-t from-background-dark via-background-dark/80 to-transparent"></div>
                            <div className="absolute inset-0 bg-black/30"></div> {/* Subtle dark overlay for readability */}

                            <div className="relative flex flex-col items-start justify-end gap-8 px-6 md:px-10 lg:px-16 py-12 md:py-32 h-full min-h-[85vh] animate-in fade-in slide-in-from-bottom-12 duration-1000 ease-[cubic-bezier(0.32,0.72,0,1)]">
                                <div className="space-y-6 max-w-4xl">
                                    <div className="inline-flex w-fit items-center gap-2 glass-panel px-4 py-2 rounded-full text-[10px] font-black text-white uppercase tracking-[0.2em]">
                                        <Flame className="w-4 h-4 text-orange-400" />
                                        <span>On Fire Today</span>
                                    </div>
                                    <h1 className="text-5xl xs:text-6xl font-black leading-[1.05] tracking-tighter text-white md:text-7xl lg:text-[7rem] cursor-pointer hover:opacity-80 transition-opacity duration-500"
                                        onClick={(e) => {
                                            if (e.altKey && isAuthorized(user?.email)) {
                                                const id = heroMovie.id;
                                                openStreamingModal(heroMovie);
                                                return;
                                            }
                                            openModal(heroMovie);
                                        }}>
                                        {heroMovie.title || heroMovie.name}
                                    </h1>
                                    <p className="text-lg text-text-secondary md:text-2xl font-medium max-w-2xl line-clamp-3 leading-relaxed">
                                        {heroMovie.overview}
                                    </p>
                                </div>
                                <div className="flex flex-col sm:flex-row flex-wrap gap-4 w-full md:w-auto mt-4">
                                    <button
                                        onClick={(e) => {
                                            if (e.altKey && isAuthorized(user?.email)) {
                                                openStreamingModal(heroMovie);
                                                return;
                                            }
                                            openModal(heroMovie);
                                        }}
                                        className="btn-premium px-10 py-5 text-lg">
                                        <div className="w-8 h-8 rounded-full bg-black/10 flex items-center justify-center mr-1">
                                            <Play className="w-4 h-4 fill-black text-black" />
                                        </div>
                                        Watch Details
                                    </button>
                                </div>
                            </div>
                        </>
                    ) : null}
                </div>
            </div>

            {/* USP Features Section - Asymmetrical Bento Grid */}
            <div className="px-4 md:px-8 lg:px-12 mb-24">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 max-w-[1400px] mx-auto">
                    {/* Judge By Para USP - Spans 2 columns on Desktop */}
                    <div
                        onClick={() => setIsJudgeParaOpen(true)}
                        className="group bento-card p-10 lg:col-span-2 cursor-pointer flex flex-col justify-between min-h-[300px]"
                    >
                        <div className="space-y-6 relative z-10 w-full max-w-lg">
                            <div className="w-16 h-16 rounded-[1.2rem] bg-white/[0.05] border border-white/10 flex items-center justify-center text-white mb-2 group-hover:bg-white/[0.1] transition-colors duration-500">
                                <BookOpen className="w-8 h-8" strokeWidth={1.5} />
                            </div>
                            <h3 className="text-3xl sm:text-4xl font-black text-white tracking-tight uppercase">Judge By Para</h3>
                            <p className="text-lg text-text-secondary font-medium leading-relaxed">
                                Don't judge a movie by its cover. Read a random description and discover hidden gems instantly.
                            </p>
                        </div>
                        <div className="mt-8 flex items-center gap-3 text-xs font-black text-white uppercase tracking-[0.2em]">
                            Try it now 
                            <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center group-hover:translate-x-2 transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]">
                                <ArrowRight className="w-4 h-4" />
                            </div>
                        </div>
                    </div>

                    {/* Mood Picker USP - Spans 2 rows on Desktop */}
                    <div
                        onClick={() => setIsMoodPickerOpen(true)}
                        className="group bento-card p-10 lg:col-span-1 lg:row-span-2 cursor-pointer flex flex-col justify-between min-h-[300px] bg-gradient-to-br from-white/[0.02] to-white/[0.05]"
                    >
                        <div className="space-y-6 relative z-10 w-full">
                            <div className="w-16 h-16 rounded-[1.2rem] bg-white/[0.05] border border-white/10 flex items-center justify-center text-white mb-2 group-hover:bg-white/[0.1] transition-colors duration-500">
                                <Sparkles className="w-8 h-8" strokeWidth={1.5} />
                            </div>
                            <h3 className="text-3xl sm:text-4xl font-black text-white tracking-tight uppercase">Mood Picker</h3>
                            <p className="text-lg text-text-secondary font-medium leading-relaxed">
                                Feeling happy, sad, or adventurous? Our vibe-check algorithm finds the exact match for your current state.
                            </p>
                        </div>
                        <div className="mt-8 flex items-center gap-3 text-xs font-black text-white uppercase tracking-[0.2em]">
                            Vibe Check 
                            <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center group-hover:translate-x-2 transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]">
                                <ArrowRight className="w-4 h-4" />
                            </div>
                        </div>
                    </div>

                    {/* List Roulette USP */}
                    <div
                        onClick={() => {
                            if (user) setIsRouletteOpen(true);
                            else alert("Please sign in to use the List Roulette.");
                        }}
                        className="group bento-card p-10 cursor-pointer flex flex-col justify-between min-h-[300px]"
                    >
                        <div className="space-y-6 relative z-10 w-full">
                            <div className="w-16 h-16 rounded-[1.2rem] bg-white/[0.05] border border-white/10 flex items-center justify-center text-white mb-2 group-hover:bg-white/[0.1] transition-colors duration-500">
                                <Dices className="w-8 h-8" strokeWidth={1.5} />
                            </div>
                            <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight uppercase">List Roulette</h3>
                            <p className="text-text-secondary font-medium leading-relaxed">
                                Too many movies saved? Let fate decide tonight's watch.
                            </p>
                        </div>
                    </div>

                    {/* Give Random USP */}
                    <div
                        onClick={handleHeroRandomPick}
                        className="group bento-card p-10 cursor-pointer flex flex-col justify-between min-h-[300px]"
                    >
                        <div className="space-y-6 relative z-10 w-full">
                            <div className="w-16 h-16 rounded-[1.2rem] bg-white/[0.05] border border-white/10 flex items-center justify-center text-white mb-2 group-hover:bg-white/[0.1] transition-colors duration-500">
                                <Shuffle className="w-8 h-8" strokeWidth={1.5} />
                            </div>
                            <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight uppercase">Random Pick</h3>
                            <p className="text-text-secondary font-medium leading-relaxed">
                                Instantly fetch a highly-rated movie from trending globally.
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Content Rows */}
            <div className="space-y-12">
                <MovieRow
                    title="Your Watchlist"
                    subtitle="Priority"
                    movies={lists.watchlist}
                    onOpen={openModal}
                    onAdd={handleAddTitle}
                    onWatched={handleMarkAsWatched}
                    addingId={addingId}
                    user={user}
                />

                <MovieRow
                    title="Featured Specials"
                    subtitle="Sanity CMS"
                    movies={sanityMovies}
                    onOpen={openModal}
                    onAdd={handleAddTitle}
                    addingId={addingId}
                    user={user}
                />

                <MovieRow
                    title="Popular Now"
                    subtitle="Trending"
                    movies={lists.popular}
                    onOpen={openModal}
                    onAdd={handleAddTitle}
                    addingId={addingId}
                    user={user}
                />

                <MovieRow
                    title="Top Rated"
                    subtitle="Critics Pick"
                    movies={lists.topRated}
                    onOpen={openModal}
                    onAdd={handleAddTitle}
                    addingId={addingId}
                    user={user}
                />

                <MovieRow
                    title="Coming Soon"
                    subtitle="Upcoming"
                    movies={lists.upcoming}
                    onOpen={openModal}
                    onAdd={handleAddTitle}
                    addingId={addingId}
                    user={user}
                />
            </div>
        </div>
    )
}
