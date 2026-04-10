import React from 'react';
import { X, Play, Server } from 'lucide-react';

export default function StreamingModal({ isOpen, onClose, movie }) {
    if (!isOpen || !movie) return null;

    const type = movie.media_type === 'tv' || movie.type === 'tv' || (!movie.title && movie.name) ? 'tv' : 'movie';
    const id = movie.id || movie.tmdb_id;

    const handleSelect = (url) => {
        window.open(url, '_blank');
        onClose();
    };

    return (
        <div className="fixed inset-0 z-[400] flex items-center justify-center p-4 bg-black/95 animate-in fade-in duration-200">
            <div className="absolute inset-0" onClick={onClose}></div>
            <div className="relative w-full max-w-sm bg-surface-dark border border-border-color flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
                <div className="p-4 border-b border-white/10 flex justify-between items-center bg-surface-dark">
                    <h3 className="font-bold text-lg text-white">Choose Server</h3>
                    <button onClick={onClose} className="p-1.5 hover:bg-surface-hover text-text-secondary hover:text-white transition-colors">
                        <X className="w-5 h-5" />
                    </button>
                </div>
                <div className="p-4 space-y-3">
                    <button 
                        onClick={() => handleSelect(`https://cinehd.app/${type}/${id}`)}
                        className="w-full flex items-center gap-4 p-4 bg-surface-dark hover:bg-surface-hover border border-border-color hover:border-primary transition-all group"
                    >
                        <div className="w-10 h-10 border border-border-color flex items-center justify-center group-hover:border-primary group-hover:text-primary transition-colors">
                            <Play className="w-5 h-5" />
                        </div>
                        <div className="flex flex-col items-start">
                            <span className="font-bold text-white text-base">CineHD</span>
                            <span className="text-xs text-text-secondary">Public Server</span>
                        </div>
                    </button>

                    <button 
                        onClick={() => handleSelect(`https://viewly-watch.kridleapps.tech/watch/${type}/${id}`)}
                        className="w-full flex items-center gap-4 p-4 bg-surface-dark hover:bg-surface-hover border border-border-color hover:border-white transition-all group"
                    >
                        <div className="w-10 h-10 border border-border-color flex items-center justify-center group-hover:border-white group-hover:text-white transition-colors">
                            <Server className="w-5 h-5" />
                        </div>
                        <div className="flex flex-col items-start">
                            <span className="font-bold text-white text-base">Kridle Server</span>
                            <span className="text-xs text-text-secondary">Private Network</span>
                        </div>
                    </button>
                </div>
            </div>
        </div>
    );
}
