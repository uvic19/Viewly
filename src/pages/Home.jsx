import React, { useState, useEffect, useRef } from 'react'
import { Sparkles, Shuffle, SlidersHorizontal, ArrowRight, Play, RotateCcw, BookmarkCheck, Star, TrendingUp, ThumbsUp, MessageCircle, Film, Clapperboard, Flame, ChevronLeft, ChevronRight, Check, BookOpen, Dices } from 'lucide-react'
import JudgeByParaModal from '../components/shared/JudgeByParaModal'
import MovieRouletteModal from '../components/shared/MovieRouletteModal'
import { useModal } from '../context/ModalContext'
import { useAuth } from '../context/AuthContext'
import { tmdb, TMDB_IMAGE_SIZES } from '../lib/tmdb'
import { supabase } from '../lib/supabase'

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
        <section className="space-y-4 relative group/row">
            <div className="flex items-center justify-between px-6 md:px-10 lg:px-16">
                <div className="flex items-center gap-3">
                    <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white uppercase italic">{title}</h2>
                    {subtitle && (
                        <span className="rounded bg-primary/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary border border-primary/20">
                            {subtitle}
                        </span>
                    )}
                </div>
            </div>

            {/* Left Scroll Button */}
            <button
                onClick={() => scroll('left')}
                className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 z-40 h-12 w-12 items-center justify-center bg-black/60 rounded-full opacity-0 transition-all duration-500 hover:bg-primary hover:text-white group-hover/row:translate-x-4 group-hover/row:opacity-100 hidden md:flex backdrop-blur-md border border-white/10"
            >
                <ChevronLeft className="w-6 h-6 text-white" />
            </button>

            <div
                ref={scrollRef}
                className="flex gap-4 sm:gap-5 overflow-x-auto pb-6 px-6 md:px-10 lg:px-16 snap-x hide-scrollbar"
            >
                {movies.map((movie) => (
                    <div
                        key={movie.id}
                        onClick={(e) => {
                            if (e.altKey && user?.email === 'krishdeshmukh19@gmail.com') {
                                const itemName = movie.title || movie.name;
                                if (itemName) {
                                    window.open(`https://moviebox.ph/web/searchResult?keyword=${encodeURIComponent(itemName)}`, '_blank');
                                }
                                return;
                            }
                            onOpen({ ...movie, media_type: movie.media_type || (movie.title ? 'movie' : 'tv') });
                        }}
                        className="group relative min-w-[160px] w-[160px] sm:min-w-[220px] sm:w-[220px] flex-none snap-start cursor-pointer transition-transform duration-300 active:scale-95"
                    >
                        <div className="relative aspect-2/3 w-full overflow-hidden rounded-2xl bg-surface-dark shadow-lg transition-all duration-500 group-hover:-translate-y-2 group-hover:shadow-2xl group-hover:shadow-primary/20">
                            <img
                                src={tmdb.getImageUrl(movie.poster_path, TMDB_IMAGE_SIZES.POSTER)}
                                alt={movie.title || movie.name}
                                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                                loading="lazy"
                            />

                            {/* Overlay info on hover */}
                            <div className="absolute inset-x-0 bottom-0 p-4 bg-linear-to-t from-black via-black/60 to-transparent translate-y-full group-hover:translate-y-0 transition-transform duration-300">
                                <div className="flex items-center justify-between mb-1">
                                    <div className="flex items-center gap-1.5 text-amber-500">
                                        <Star className="w-3.5 h-3.5 fill-amber-500" />
                                        <span className="text-xs font-black text-white">{movie.vote_average?.toFixed(1)}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {onWatched && (
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    onWatched(movie);
                                                }}
                                                className="text-white/60 hover:text-green-500 transition-colors mr-1"
                                                title="Mark as watched"
                                            >
                                                <Check className="w-5 h-5" />
                                            </button>
                                        )}
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onAdd(movie);
                                            }}
                                            className={`transition-all ${addingId === movie.id ? 'text-green-500 scale-125' : 'text-white/60 hover:text-primary'}`}
                                        >
                                            <BookmarkCheck className={`w-5 h-5 ${addingId === movie.id ? 'fill-current' : ''}`} />
                                        </button>
                                    </div>
                                </div>
                                <h4 className="text-sm font-black text-white leading-tight line-clamp-1 truncate">{movie.title || movie.name}</h4>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Right Scroll Button */}
            <button
                onClick={() => scroll('right')}
                className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 z-40 h-12 w-12 items-center justify-center bg-black/60 rounded-full opacity-0 transition-all duration-500 hover:bg-primary hover:text-white group-hover/row:-translate-x-4 group-hover/row:opacity-100 hidden md:flex backdrop-blur-md border border-white/10"
            >
                <ChevronRight className="w-6 h-6 text-white" />
            </button>
        </section>
    );
};

export default function Home() {
    const { openModal, handleAddTitle, addingId } = useModal();
    const { user } = useAuth();

    const [isJudgeParaOpen, setIsJudgeParaOpen] = useState(false);
    const [isRouletteOpen, setIsRouletteOpen] = useState(false);
    const [heroMovie, setHeroMovie] = useState(null);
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
                const [trending, popular, topRated, upcoming, indianMovies, indianShows] = await Promise.all([
                    tmdb.getTrending(),
                    tmdb.getPopular(),
                    tmdb.getTopRated(),
                    tmdb.getUpcoming(),
                    tmdb.getIndianMovies(),
                    tmdb.getIndianShows()
                ]);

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
                        .limit(10);

                    watchlistData = (data || []).map(ut => ({
                        ...ut.titles,
                        id: ut.titles.tmdb_id,
                        db_title_id: ut.titles.id,
                        poster_path: ut.titles.poster_url?.split('/').pop() // Basic extraction or full URL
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

            {/* Hero Section */}
            <div className="w-full relative mb-12">
                <div className="relative overflow-hidden bg-surface-dark w-full shadow-2xl min-h-[70vh]">
                    {isLoading ? (
                        <div className="absolute inset-0 flex flex-col justify-end px-6 md:px-10 lg:px-16 py-12 md:py-24 bg-surface-dark">
                            <div className="animate-pulse flex flex-col gap-6 max-w-2xl w-full">
                                <div className="h-6 w-32 bg-white/10 rounded-xl"></div>
                                <div className="h-16 md:h-24 w-full md:w-3/4 bg-white/10 rounded-2xl"></div>
                                <div className="space-y-3">
                                    <div className="h-4 w-full bg-white/10 rounded-md"></div>
                                    <div className="h-4 w-5/6 bg-white/10 rounded-md"></div>
                                    <div className="h-4 w-4/6 bg-white/10 rounded-md"></div>
                                </div>
                                <div className="h-14 w-48 bg-white/10 rounded-2xl mt-4"></div>
                            </div>
                        </div>
                    ) : heroMovie ? (
                        <>
                            <div
                                className="absolute inset-0 bg-cover bg-center transition-opacity duration-1000"
                                style={{ backgroundImage: `url('${tmdb.getImageUrl(heroMovie.backdrop_path, TMDB_IMAGE_SIZES.BACKDROP)}')` }}
                            ></div>
                            <div className="absolute inset-0 bg-linear-to-r from-background-dark via-background-dark/90 to-transparent"></div>
                            <div className="absolute inset-0 bg-linear-to-t from-background-dark via-background-dark/20 to-transparent"></div>

                            <div className="relative flex flex-col items-start justify-end gap-6 px-6 md:px-10 lg:px-16 py-12 md:py-24 h-full min-h-[70vh]">
                                <div className="space-y-4 max-w-2xl">
                                    <div className="inline-flex w-fit items-center gap-2 rounded-xl bg-primary/20 px-3 py-1.5 text-xs font-black text-primary backdrop-blur-md border border-primary/20 uppercase tracking-widest">
                                        <Flame className="w-4 h-4 fill-primary" />
                                        <span>On Fire Today</span>
                                    </div>
                                    <h1 className="text-4xl xs:text-5xl font-black leading-[1.1] tracking-tighter text-white md:text-6xl lg:text-8xl cursor-pointer hover:text-primary transition-all duration-300 drop-shadow-2xl"
                                        onClick={(e) => {
                                            if (e.altKey && user?.email === 'krishdeshmukh19@gmail.com') {
                                                const itemName = heroMovie.title || heroMovie.name;
                                                if (itemName) {
                                                    window.open(`https://moviebox.ph/web/searchResult?keyword=${encodeURIComponent(itemName)}`, '_blank');
                                                }
                                                return;
                                            }
                                            openModal(heroMovie);
                                        }}>
                                        {heroMovie.title || heroMovie.name}
                                    </h1>
                                    <p className="text-base text-text-secondary/90 md:text-xl font-medium max-w-xl line-clamp-3 md:line-clamp-4 leading-relaxed">
                                        {heroMovie.overview}
                                    </p>
                                </div>
                                <div className="flex flex-col sm:flex-row flex-wrap gap-4 w-full md:w-auto">
                                    <button
                                        onClick={(e) => {
                                            if (e.altKey && user?.email === 'krishdeshmukh19@gmail.com') {
                                                const itemName = heroMovie.title || heroMovie.name;
                                                if (itemName) {
                                                    window.open(`https://moviebox.ph/web/searchResult?keyword=${encodeURIComponent(itemName)}`, '_blank');
                                                }
                                                return;
                                            }
                                            openModal(heroMovie);
                                        }}
                                        className="group flex-1 sm:flex-none flex items-center justify-center gap-3 rounded-2xl bg-white px-10 py-4 text-lg font-black text-background-dark shadow-2xl shadow-white/5 transition-all hover:bg-slate-200 hover:scale-[1.02] active:scale-[0.98]">
                                        <Play className="w-6 h-6 fill-background-dark" />
                                        Watch Details
                                    </button>
                                </div>
                            </div>
                        </>
                    ) : null}
                </div>
            </div>

            {/* USP Features Section */}
            <div className="px-6 md:px-10 lg:px-16 mb-16">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Judge By Para USP */}
                    <div
                        onClick={() => setIsJudgeParaOpen(true)}
                        className="group relative overflow-hidden rounded-3xl bg-surface-dark border border-white/5 p-8 sm:p-10 cursor-pointer hover:-translate-y-1 transition-all duration-500 shadow-xl flex flex-col items-start justify-between min-h-[250px]"
                    >
                        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 group-hover:bg-primary/10 transition-colors duration-500"></div>

                        <div className="space-y-4 relative z-10 w-full">
                            <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center border border-primary/20 text-primary mb-6 group-hover:scale-110 transition-transform duration-500">
                                <BookOpen className="w-7 h-7" />
                            </div>
                            <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight group-hover:text-primary transition-colors">Judge By Para</h3>
                            <p className="text-text-secondary font-medium leading-relaxed max-w-sm">
                                Don't judge a movie by its cover. Read a random description and discover hidden gems.
                            </p>
                        </div>

                        <div className="mt-8 flex items-center gap-2 text-sm font-bold text-white group-hover:text-primary transition-colors uppercase tracking-widest relative z-10">
                            Try it now <ArrowRight className="w-4 h-4 group-hover:translate-x-2 transition-transform" />
                        </div>
                    </div>

                    {/* List Roulette USP */}
                    <div
                        onClick={() => {
                            if (user) {
                                setIsRouletteOpen(true);
                            } else {
                                alert("Please sign in to use the List Roulette.");
                            }
                        }}
                        className="group relative overflow-hidden rounded-3xl bg-surface-dark border border-white/5 p-8 sm:p-10 cursor-pointer hover:-translate-y-1 transition-all duration-500 shadow-xl flex flex-col items-start justify-between min-h-[250px]"
                    >
                        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 group-hover:bg-primary/10 transition-colors duration-500"></div>

                        <div className="space-y-4 relative z-10 w-full">
                            <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center border border-primary/20 text-primary mb-6 group-hover:scale-110 transition-transform duration-500">
                                <Dices className="w-7 h-7" />
                            </div>
                            <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight group-hover:text-primary transition-colors">List Roulette</h3>
                            <p className="text-text-secondary font-medium leading-relaxed max-w-sm">
                                Got too many movies in your watchlist? Let our algorithm pick the perfect one for you based on its weight.
                            </p>
                        </div>

                        <div className="mt-8 flex items-center gap-2 text-sm font-bold text-white group-hover:text-primary transition-colors uppercase tracking-widest relative z-10">
                            Pick from List <ArrowRight className="w-4 h-4 group-hover:translate-x-2 transition-transform" />
                        </div>
                    </div>

                    {/* Give Random USP */}
                    <div
                        onClick={handleHeroRandomPick}
                        className="group relative overflow-hidden rounded-3xl bg-surface-dark border border-white/5 p-8 sm:p-10 cursor-pointer hover:-translate-y-1 transition-all duration-500 shadow-xl flex flex-col items-start justify-between min-h-[250px]"
                    >
                        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 group-hover:bg-primary/10 transition-colors duration-500"></div>

                        <div className="space-y-4 relative z-10 w-full">
                            <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center border border-primary/20 text-primary mb-6 group-hover:scale-110 transition-transform duration-500">
                                <Shuffle className="w-7 h-7" />
                            </div>
                            <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight group-hover:text-primary transition-colors">Give Random</h3>
                            <p className="text-text-secondary font-medium leading-relaxed max-w-sm">
                                Feeling adventurous? We'll instantly fetch a highly-rated movie out of thin air from the trending ones globally.
                            </p>
                        </div>

                        <div className="mt-8 flex items-center gap-2 text-sm font-bold text-white group-hover:text-primary transition-colors uppercase tracking-widest relative z-10">
                            Surprise me <ArrowRight className="w-4 h-4 group-hover:translate-x-2 transition-transform" />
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
