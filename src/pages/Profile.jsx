import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { tmdb } from '../lib/tmdb';
import { Film, Play, Clock, Star, Users, Briefcase, Activity, CalendarDays, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Profile() {
    const { user, signOut } = useAuth();
    const navigate = useNavigate();

    const [isLoading, setIsLoading] = useState(true);
    const [progress, setProgress] = useState(0);
    
    const [stats, setStats] = useState({
        totalWatched: 0,
        totalMovies: 0,
        totalTv: 0,
        totalMinutes: 0,
        topGenres: [],
        topActors: [],
        topDirectors: []
    });

    useEffect(() => {
        if (!user) {
            navigate('/login');
            return;
        }

        const fetchStats = async () => {
            setIsLoading(true);
            try {
                // Fetch all watched titles
                const { data: watchedTitles, error } = await supabase
                    .from('user_titles')
                    .select('titles(*)')
                    .eq('user_id', user.id)
                    .eq('status', 'watched');

                if (error) throw error;

                if (!watchedTitles || watchedTitles.length === 0) {
                    setIsLoading(false);
                    return; // nothing to calculate
                }

                let mCount = 0;
                let tCount = 0;
                let minutes = 0;
                
                const genresMap = {};
                const actorsMap = {};
                const directorsMap = {};

                // To prevent hitting TMDB rate limits too hard, chunk the requests (e.g. 10 at a time)
                const chunkSize = 15;
                for (let i = 0; i < watchedTitles.length; i += chunkSize) {
                    const chunk = watchedTitles.slice(i, i + chunkSize);
                    
                    await Promise.all(chunk.map(async (item) => {
                        try {
                            const details = await tmdb.getDetails(item.titles.tmdb_id, item.titles.type);
                            if (!details) return;

                            if (item.titles.type === 'movie') {
                                mCount++;
                                minutes += details.runtime || 0;
                            } else {
                                tCount++;
                                // Estimate TV time runtime * number of episodes
                                const avgRunTime = details.episode_run_time?.[0] || 45;
                                const eps = details.number_of_episodes || 1;
                                minutes += (avgRunTime * eps);
                            }

                            if (details.genres) {
                                details.genres.forEach(g => {
                                    genresMap[g.name] = (genresMap[g.name] || 0) + 1;
                                });
                            }

                            if (details.credits?.cast) {
                                // Only count top 4 cast members to avoid extras inflating
                                details.credits.cast.slice(0, 4).forEach(actor => {
                                    actorsMap[actor.name] = (actorsMap[actor.name] || 0) + 1;
                                });
                            }

                            if (details.credits?.crew) {
                                details.credits.crew
                                    .filter(c => c.job === 'Director')
                                    .forEach(dir => {
                                        directorsMap[dir.name] = (directorsMap[dir.name] || 0) + 1;
                                    });
                            }

                        } catch (err) {
                            console.error('Failed to get details for', item.titles.title);
                        }
                    }));
                    
                    setProgress(Math.round(((i + chunk.length) / watchedTitles.length) * 100));
                }

                // Sort the maps
                const sortMap = (map) => Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 5);

                setStats({
                    totalWatched: watchedTitles.length,
                    totalMovies: mCount,
                    totalTv: tCount,
                    totalMinutes: minutes,
                    topGenres: sortMap(genresMap),
                    topActors: sortMap(actorsMap),
                    topDirectors: sortMap(directorsMap)
                });

            } catch (err) {
                console.error('Failed to load stats', err);
            } finally {
                setIsLoading(false);
            }
        };

        fetchStats();
    }, [user, navigate]);

    if (!user) return null;

    const daysWatched = (stats.totalMinutes / (60 * 24)).toFixed(1);

    return (
        <div className="min-h-screen pt-4 md:pt-8 pb-20 fade-in px-4 lg:px-8 max-w-[1200px] mx-auto">
            {/* Header / Profile Info */}
            <div className="bg-surface-dark border border-white/5 rounded-3xl p-8 mb-8 shadow-2xl relative overflow-hidden backdrop-blur-xl">
                {/* Decorative background flair */}
                <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 rounded-full blur-[100px] -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>

                <div className="flex flex-col sm:flex-row items-center sm:items-start gap-8 relative z-10">
                    <div 
                        className="w-32 h-32 rounded-full border-4 border-surface shadow-xl bg-cover bg-center shrink-0 ring-4 ring-primary/20"
                        style={{ backgroundImage: user.user_metadata?.avatar_url ? `url('${user.user_metadata.avatar_url}')` : "url('https://lh3.googleusercontent.com/aida-public/AB6AXuD22UXa19q6juUhroXWi_6zBno1_1FHxRSiNxyIvuIBkWLqyPTVXof8d8ZnFRdNIhOWuMB5255CaywncSnoJHABt_nrcSuEYPl4w8brssS5B_ks3-Ix4EXOT7VugKhnpIqj7GRYDn-GpbT2gjjoUfP9FZvnwkeyKF2WeduJTjWixbkkSJOsKW_WdhEZHMv6TjblX8HM7ETy6ZuPyo05taJ0IdHFzu1rnbxIxQWYKHLB0xUXNHLiFj_ciM0dRaHSpHOEprComYhRub4')" }}
                    ></div>
                    <div className="flex-1 text-center sm:text-left">
                        <h1 className="text-4xl font-black text-white mb-2 tracking-tight">
                            {user.user_metadata?.full_name || user.email.split('@')[0]}
                        </h1>
                        <p className="text-text-secondary text-sm font-medium bg-white/5 inline-flex px-3 py-1 rounded-full items-center gap-2 border border-white/10 shadow-inner">
                            <span className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]"></span>
                            Pro Watcher
                        </p>
                    </div>
                    <div className="flex flex-col gap-3 w-full sm:w-auto mt-4 sm:mt-0">
                        <button
                            onClick={() => {
                                signOut();
                                navigate('/login');
                            }}
                            className="w-full sm:w-auto px-6 py-2.5 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white font-bold rounded-xl transition-all border border-red-500/20 hover:border-red-500 shadow-lg hover:shadow-red-500/25"
                        >
                            Sign Out
                        </button>
                    </div>
                </div>
            </div>

            {isLoading ? (
                <div className="flex flex-col items-center justify-center p-20 bg-surface-dark border border-white/5 rounded-3xl min-h-[400px]">
                    <div className="relative mb-6">
                        <div className="w-20 h-20 border-4 border-white/10 rounded-full"></div>
                        <div className="absolute inset-0 border-4 border-primary rounded-full border-t-transparent animate-spin"></div>
                        <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-primary">{progress}%</div>
                    </div>
                    <h3 className="text-xl font-bold text-white mb-2">Analyzing Your Watch History</h3>
                    <p className="text-text-secondary text-center max-w-md">
                        We are crunching the numbers across all the titles you've watched to generate your personalized stats dashboard.
                    </p>
                </div>
            ) : stats.totalWatched === 0 ? (
                <div className="flex flex-col items-center justify-center p-20 bg-surface-dark border border-white/5 rounded-3xl min-h-[400px]">
                    <div className="w-24 h-24 bg-white/5 rounded-full flex items-center justify-center mb-6">
                        <Activity className="w-12 h-12 text-white/20" />
                    </div>
                    <h3 className="text-2xl font-bold text-white mb-2">No watches yet!</h3>
                    <p className="text-text-secondary text-center mb-8 max-w-sm">
                        Start marking movies and TV shows as "Watched" from your libraries or the explore page to see your stats here.
                    </p>
                    <button
                        onClick={() => navigate('/explore')}
                        className="px-8 py-3 bg-primary text-white font-bold rounded-xl hover:bg-primary-dark transition-colors shadow-lg shadow-primary/20"
                    >
                        Explore Content
                    </button>
                </div>
            ) : (
                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-5 duration-500">
                    <h2 className="text-2xl font-black text-white px-2 flex items-center gap-3">
                        <Activity className="w-6 h-6 text-primary" />
                        Viewing Insights
                    </h2>

                    {/* Quick Stats Grid */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
                        <div className="bg-surface-dark p-6 rounded-3xl border border-white/5 relative overflow-hidden group hover:border-white/10 transition-colors shadow-xl">
                            <div className="absolute -right-4 -top-4 w-24 h-24 bg-indigo-500/10 rounded-full blur-xl group-hover:bg-indigo-500/20 transition-all"></div>
                            <Clock className="w-8 h-8 text-indigo-400 mb-4" />
                            <h4 className="text-sm font-bold text-text-secondary uppercase tracking-wider mb-1">Time Spent</h4>
                            <div className="flex items-baseline gap-2">
                                <span className="text-3xl sm:text-4xl font-black text-white">{daysWatched}</span>
                                <span className="text-sm font-medium text-white/50">days</span>
                            </div>
                        </div>

                        <div className="bg-surface-dark p-6 rounded-3xl border border-white/5 relative overflow-hidden group hover:border-white/10 transition-colors shadow-xl">
                            <div className="absolute -right-4 -top-4 w-24 h-24 bg-emerald-500/10 rounded-full blur-xl group-hover:bg-emerald-500/20 transition-all"></div>
                            <Play className="w-8 h-8 text-emerald-400 mb-4" />
                            <h4 className="text-sm font-bold text-text-secondary uppercase tracking-wider mb-1">Total Titles</h4>
                            <div className="flex items-baseline gap-2">
                                <span className="text-3xl sm:text-4xl font-black text-white">{stats.totalWatched}</span>
                            </div>
                        </div>

                        <div className="bg-surface-dark p-6 rounded-3xl border border-white/5 relative overflow-hidden group hover:border-white/10 transition-colors shadow-xl">
                            <div className="absolute -right-4 -top-4 w-24 h-24 bg-rose-500/10 rounded-full blur-xl group-hover:bg-rose-500/20 transition-all"></div>
                            <Film className="w-8 h-8 text-rose-400 mb-4" />
                            <h4 className="text-sm font-bold text-text-secondary uppercase tracking-wider mb-1">Movies</h4>
                            <div className="flex items-baseline gap-2">
                                <span className="text-3xl sm:text-4xl font-black text-white">{stats.totalMovies}</span>
                            </div>
                        </div>

                        <div className="bg-surface-dark p-6 rounded-3xl border border-white/5 relative overflow-hidden group hover:border-white/10 transition-colors shadow-xl">
                            <div className="absolute -right-4 -top-4 w-24 h-24 bg-amber-500/10 rounded-full blur-xl group-hover:bg-amber-500/20 transition-all"></div>
                            <CalendarDays className="w-8 h-8 text-amber-400 mb-4" />
                            <h4 className="text-sm font-bold text-text-secondary uppercase tracking-wider mb-1">TV Shows</h4>
                            <div className="flex items-baseline gap-2">
                                <span className="text-3xl sm:text-4xl font-black text-white">{stats.totalTv}</span>
                            </div>
                        </div>
                    </div>

                    {/* Deep Dives */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {/* Top Genres */}
                        <div className="bg-surface-dark p-6 rounded-3xl border border-white/5 shadow-xl">
                            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-white/5">
                                <Star className="w-5 h-5 text-yellow-500" />
                                <h3 className="text-lg font-bold text-white">Top Genres</h3>
                            </div>
                            <div className="space-y-4">
                                {stats.topGenres.map(([genre, count], index) => (
                                    <div key={genre} className="flex items-center justify-between group">
                                        <div className="flex items-center gap-3">
                                            <span className="text-sm font-bold text-text-secondary w-4">{index + 1}.</span>
                                            <span className="font-medium text-white/90 group-hover:text-primary transition-colors">{genre}</span>
                                        </div>
                                        <span className="text-xs font-bold bg-white/5 px-2.5 py-1 rounded-md text-white/70">{count} lists</span>
                                    </div>
                                ))}
                                {stats.topGenres.length === 0 && <p className="text-text-secondary text-sm">Not enough data.</p>}
                            </div>
                        </div>

                        {/* Top Actors */}
                        <div className="bg-surface-dark p-6 rounded-3xl border border-white/5 shadow-xl">
                            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-white/5">
                                <Users className="w-5 h-5 text-blue-400" />
                                <h3 className="text-lg font-bold text-white">Top Actors</h3>
                            </div>
                            <div className="space-y-4">
                                {stats.topActors.map(([actor, count], index) => (
                                    <div key={actor} className="flex items-center justify-between group">
                                        <div className="flex items-center gap-3">
                                            <span className="text-sm font-bold text-text-secondary w-4">{index + 1}.</span>
                                            <span className="font-medium text-white/90 group-hover:text-primary transition-colors">{actor}</span>
                                        </div>
                                        <span className="text-xs font-bold bg-white/5 px-2.5 py-1 rounded-md text-white/70">{count} times</span>
                                    </div>
                                ))}
                                {stats.topActors.length === 0 && <p className="text-text-secondary text-sm">Not enough data.</p>}
                            </div>
                        </div>

                        {/* Top Directors */}
                        <div className="bg-surface-dark p-6 rounded-3xl border border-white/5 shadow-xl">
                            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-white/5">
                                <Briefcase className="w-5 h-5 text-purple-400" />
                                <h3 className="text-lg font-bold text-white">Top Directors</h3>
                            </div>
                            <div className="space-y-4">
                                {stats.topDirectors.map(([director, count], index) => (
                                    <div key={director} className="flex items-center justify-between group">
                                        <div className="flex items-center gap-3">
                                            <span className="text-sm font-bold text-text-secondary w-4">{index + 1}.</span>
                                            <span className="font-medium text-white/90 group-hover:text-primary transition-colors">{director}</span>
                                        </div>
                                        <span className="text-xs font-bold bg-white/5 px-2.5 py-1 rounded-md text-white/70">{count} times</span>
                                    </div>
                                ))}
                                {stats.topDirectors.length === 0 && <p className="text-text-secondary text-sm">Not enough data.</p>}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
