import React, { useState, useEffect } from 'react';
import { X, BookOpen, Sparkles, Loader2 } from 'lucide-react';
import { tmdb } from '../../lib/tmdb';
import { useModal } from '../../context/ModalContext';

export default function JudgeByParaModal({ isOpen, onClose }) {
    const { openModal } = useModal();
    const [isLoading, setIsLoading] = useState(true);
    const [items, setItems] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isFlipping, setIsFlipping] = useState(false);

    useEffect(() => {
        if (!isOpen) {
            setItems([]);
            return;
        }

        const fetchPool = async () => {
            setIsLoading(true);
            try {
                // Fetch multiple prominent sources
                const [trending, popular, topRated, indianMovies, indianShows] = await Promise.all([
                    tmdb.getTrending(),
                    tmdb.getPopular(),
                    tmdb.getTopRated(),
                    tmdb.getIndianMovies(),
                    tmdb.getIndianShows()
                ]);

                let pool = [...trending, ...popular, ...topRated, ...indianMovies, ...indianShows]
                    .filter(Boolean)
                    .filter(i => i.overview && i.overview.length > 50); // Ensure they have a decent description

                // Remove duplicates
                const uniqueIds = new Set();
                pool = pool.filter(i => {
                    const id = i.id || i.tmdb_id;
                    if (uniqueIds.has(id)) return false;
                    uniqueIds.add(id);
                    return true;
                });

                // Shuffle the pool to make it truly random
                pool.sort(() => Math.random() - 0.5);
                setItems(pool);
                setCurrentIndex(0);
            } catch (error) {
                console.error("Failed to load pool for Judge by Para:", error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchPool();
    }, [isOpen]);

    const handleNext = () => {
        setIsFlipping(true);
        setTimeout(() => {
            setCurrentIndex(prev => prev + 1);
            setIsFlipping(false);
        }, 300);
    };

    const handleKnowMore = () => {
        const item = items[currentIndex];
        onClose();
        setTimeout(() => {
            openModal({ ...item, media_type: item.media_type || (item.title ? 'movie' : 'tv') });
        }, 100); // Slight delay for smoother transition
    };

    if (!isOpen) return null;

    const currentItem = items[currentIndex];

    return (
        <div className="fixed inset-0 z-400 flex items-center justify-center p-4 bg-black/95">
            <div className="absolute inset-0" onClick={onClose}></div>

            <div className="relative w-full max-w-3xl bg-surface-dark rounded-3xl shadow-2xl border border-white/10 flex flex-col items-center overflow-hidden animate-in fade-in zoom-in-95 duration-300 p-6 sm:p-10 min-h-[500px]">
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 z-50 p-2.5 rounded-full bg-white/5 text-white hover:bg-white/10 transition-all border border-white/10"
                >
                    <X className="w-5 h-5" />
                </button>

                <div className="text-center space-y-4 mb-8 relative z-10 w-full animate-in slide-in-from-top-4 duration-500">
                    <div className="mx-auto w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-primary/20 flex items-center justify-center mb-4 ring-1 ring-primary/30">
                        <BookOpen className="w-8 h-8 sm:w-10 sm:h-10 text-primary" />
                    </div>
                    <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight uppercase italic">Judge By Para</h2>
                    <p className="text-text-secondary font-medium text-base sm:text-lg max-w-md mx-auto">
                        Read the description. If you like what it says, discover what it is!
                    </p>
                </div>

                {isLoading ? (
                    <div className="flex-1 flex flex-col items-center justify-center w-full min-h-[200px] animate-pulse">
                        <div className="w-full max-w-xl h-[180px] sm:h-[220px] bg-white/5 rounded-2xl border border-white/10 p-6 flex flex-col justify-center items-center gap-4">
                            <div className="h-4 w-3/4 bg-white/10 rounded-md"></div>
                            <div className="h-4 w-5/6 bg-white/10 rounded-md"></div>
                            <div className="h-4 w-4/6 bg-white/10 rounded-md"></div>
                            <div className="h-4 w-1/2 bg-white/10 rounded-md"></div>
                        </div>
                    </div>
                ) : !currentItem ? (
                    <div className="flex-1 flex flex-col items-center justify-center w-full text-center">
                        <div className="w-20 h-20 bg-white/5 rounded-full flex justify-center items-center mb-6">
                            <BookOpen className="w-10 h-10 text-white/20" />
                        </div>
                        <p className="text-white text-xl font-bold mb-2">You've judged everything!</p>
                        <p className="text-text-secondary max-w-sm mb-6">We ran out of stories for now. Try again later for a new batch.</p>
                        <button onClick={onClose} className="px-8 py-3 rounded-xl bg-white/10 text-white font-bold hover:bg-white/20 transition-all">Close</button>
                    </div>
                ) : (
                    <div className="flex flex-col flex-1 w-full relative z-10 grow">
                        <div className={`flex-1 flex items-center justify-center mb-10 relative transition-all duration-300 ${isFlipping ? 'opacity-0 scale-95 translate-y-4' : 'opacity-100 scale-100 translate-y-0'}`}>

                            <div className="relative z-10 bg-surface-hover border border-white/10 rounded-2xl p-4 sm:p-6 max-w-xl w-full h-[180px] sm:h-[220px] flex flex-col">
                                <Sparkles className="absolute top-4 left-4 w-5 h-5 text-primary/40" />
                                <div className="flex-1 flex items-center justify-center overflow-y-auto px-4 sm:px-8 custom-scrollbar mt-2 mb-2">
                                    <p className="text-base sm:text-lg font-medium text-white/90 leading-relaxed text-center italic w-full">
                                        "{currentItem.overview}"
                                    </p>
                                </div>
                                <Sparkles className="absolute bottom-4 right-4 w-5 h-5 text-primary/40" />
                            </div>
                        </div>

                        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-auto w-full max-w-lg mx-auto">
                            <button
                                onClick={handleNext}
                                disabled={isFlipping}
                                className="w-full sm:flex-1 px-8 py-4 sm:py-5 rounded-2xl bg-white/5 text-white font-black text-lg hover:bg-white/10 transition-all border border-white/10 hover:border-white/20 uppercase tracking-widest flex justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Next
                            </button>
                            <button
                                onClick={handleKnowMore}
                                disabled={isFlipping}
                                className="w-full sm:flex-1 px-8 py-4 sm:py-5 rounded-2xl bg-primary text-white font-black text-lg hover:bg-primary-dark transition-all hover:scale-[1.03] active:scale-95 flex items-center justify-center gap-3 uppercase tracking-widest disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <Sparkles className="w-6 h-6" />
                                Know More
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
