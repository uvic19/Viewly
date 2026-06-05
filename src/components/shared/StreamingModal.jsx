import React, { useState, useEffect } from 'react';
import { X, Play, Server, Zap, Loader2 } from 'lucide-react';
import { tmdb } from '../../lib/tmdb';

export default function StreamingModal({ isOpen, onClose, movie }) {
    const [imdbId, setImdbId] = useState(null);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        setImdbId(movie?.imdb_id || movie?.external_ids?.imdb_id || null);
    }, [movie]);

    useEffect(() => {
        if (isOpen && movie && !imdbId) {
            const fetchImdbId = async () => {
                setIsLoading(true);
                try {
                    const type = movie.media_type === 'tv' || movie.type === 'tv' || (!movie.title && movie.name) ? 'tv' : 'movie';
                    const data = await tmdb.getDetails(movie.id || movie.tmdb_id, type);
                    const id = data.imdb_id || data.external_ids?.imdb_id;
                    setImdbId(id);
                } catch (err) {
                    console.error('Failed to fetch IMDB ID:', err);
                } finally {
                    setIsLoading(false);
                }
            };
            fetchImdbId();
        }
    }, [isOpen, movie, imdbId]);

    if (!isOpen || !movie) return null;

    const type = movie.media_type === 'tv' || movie.type === 'tv' || (!movie.title && movie.name) ? 'tv' : 'movie';
    const id = movie.id || movie.tmdb_id;

    const handleSelect = (url) => {
        window.open(url, '_blank');
        onClose();
    };

    return (
        <div className="fixed inset-0 z-[400] flex items-center justify-center p-4 bg-black/60 backdrop-blur-3xl animate-in fade-in duration-700 ease-[cubic-bezier(0.32,0.72,0,1)]">
            <div className="absolute inset-0" onClick={onClose}></div>
            <div className="relative w-full max-w-sm glass-panel rounded-[2rem] flex flex-col overflow-hidden animate-in zoom-in-95 duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] shadow-2xl">
                <div className="p-5 border-b border-white/10 flex justify-between items-center bg-white/[0.02]">
                    <h3 className="font-black text-xl text-white tracking-tight">CHOOSE SERVER</h3>
                    <button onClick={onClose} className="p-2 bg-white/5 hover:bg-white/10 rounded-full text-white transition-colors">
                        <X className="w-5 h-5" />
                    </button>
                </div>
                <div className="p-5 space-y-3">
                    <button 
                        onClick={() => handleSelect(`https://cinehd.app/${type}/${id}`)}
                        className="w-full flex items-center gap-4 p-4 glass-panel rounded-xl hover:bg-white/[0.05] hover:border-white/[0.15] transition-all duration-300 group"
                    >
                        <div className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center group-hover:bg-primary group-hover:text-black transition-colors">
                            <Play className="w-4 h-4 ml-0.5" />
                        </div>
                        <div className="flex flex-col items-start">
                            <span className="font-bold text-white text-base">CineHD</span>
                            <span className="text-xs text-white/50">Public Server</span>
                        </div>
                    </button>

                    <button 
                        onClick={() => handleSelect(`https://viewly-watch.kridleapps.tech/watch/${type}/${id}`)}
                        className="w-full flex items-center gap-4 p-4 glass-panel rounded-xl hover:bg-white/[0.05] hover:border-white/[0.15] transition-all duration-300 group"
                    >
                        <div className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center group-hover:bg-primary group-hover:text-black transition-colors">
                            <Server className="w-4 h-4" />
                        </div>
                        <div className="flex flex-col items-start">
                            <span className="font-bold text-white text-base">Kridle Server</span>
                            <span className="text-xs text-white/50">Private Network</span>
                        </div>
                    </button>

                    <button 
                        onClick={() => handleSelect(`https://moviebox.ph/web/searchResult?keyword=${encodeURIComponent(movie.title || movie.name)}`)}
                        className="w-full flex items-center gap-4 p-4 glass-panel rounded-xl hover:bg-white/[0.05] hover:border-white/[0.15] transition-all duration-300 group"
                    >
                        <div className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center group-hover:bg-primary group-hover:text-black transition-colors">
                            <Play className="w-4 h-4 ml-0.5" />
                        </div>
                        <div className="flex flex-col items-start">
                            <span className="font-bold text-white text-base">MovieBox</span>
                            <span className="text-xs text-white/50">Search on MovieBox.ph</span>
                        </div>
                    </button>

                    <button 
                        onClick={() => imdbId && handleSelect(`https://streamimdb.ru/embed/${type}/${imdbId}`)}
                        disabled={!imdbId && !isLoading}
                        className="w-full flex items-center gap-4 p-4 glass-panel rounded-xl hover:bg-white/[0.05] hover:border-white/[0.15] transition-all duration-300 group disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <div className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center group-hover:bg-amber-500 group-hover:text-black transition-colors">
                            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                        </div>
                        <div className="flex flex-col items-start">
                            <span className="font-bold text-white text-base">StreamIMDB</span>
                            <span className="text-xs text-white/50">{imdbId ? 'IMDB Server' : isLoading ? 'Fetching IMDB ID...' : 'IMDB ID Not Found'}</span>
                        </div>
                    </button>

                    <button 
                        onClick={() => handleSelect(`https://vidsrc.to/embed/${type}/${id}`)}
                        className="w-full flex items-center gap-4 p-4 glass-panel rounded-xl hover:bg-white/[0.05] hover:border-white/[0.15] transition-all duration-300 group"
                    >
                        <div className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center group-hover:bg-primary group-hover:text-black transition-colors">
                            <Play className="w-4 h-4 ml-0.5" />
                        </div>
                        <div className="flex flex-col items-start">
                            <span className="font-bold text-white text-base">VidSrc</span>
                            <span className="text-xs text-white/50">High Speed Server</span>
                        </div>
                    </button>
                </div>
            </div>
        </div>
    );
}

