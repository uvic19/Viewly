import React from 'react';
import { Play, Star, Share2, Heart, X, ChevronDown, ThumbsUp } from 'lucide-react';

export default function MovieDetailsModal({ isOpen = true, onClose }) {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-100 flex items-center justify-center p-4 bg-background-dark/80 backdrop-blur-sm">
            {/* Modal Overlay to close */}
            <div className="absolute inset-0" onClick={onClose}></div>

            {/* Modal Content */}
            <div className="relative flex flex-col md:flex-row w-full max-w-4xl bg-surface-dark rounded-2xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">

                {/* Left Column: Poster Area */}
                <div className="md:w-2/5 p-6 md:p-8 flex flex-col items-center justify-center bg-background-dark border-r border-white/5">
                    <div className="w-full max-w-[240px] aspect-2/3 rounded-xl overflow-hidden shadow-2xl shadow-black/80 bg-surface-hover relative">
                        {/* Placeholder image for Inception poster */}
                        <div
                            className="absolute inset-0 bg-cover bg-center"
                            style={{ backgroundImage: "url('https://lh3.googleusercontent.com/aida-public/AB6AXuAS0FeBmMKZrv05t4YMHFgbVy1Od3xQUvQb37BQ0A6FgC_LtkoJh9KXSxx_zhVe2RR7wgFAhVULuc6LUBgGEUx5hIVI5W_SKdhAvM7aJCrlUv1ucSIuTMvCeFEKU6F8QWqslrT0TqwxkIADyhVnb7OKD_wCzSEIICuiIT9ye0Mjh3SDvJmu9a4qMolZ5KRIoDPNIBFWAFe3km-EbtpEJaX8QvyfnX5l1mVZfKvMBHO-Gp6iVx0Clt1uFoTT76mmO22KAYqG5jbUtoI')" }}
                        ></div>
                        {/* Title text overlay at bottom like poster */}
                        <div className="absolute inset-x-0 bottom-4 text-center">
                            <span className="text-white/80 tracking-[0.3em] text-xs font-light uppercase opacity-50">Inception</span>
                        </div>
                    </div>

                    <button className="mt-8 w-full max-w-[240px] flex items-center justify-center gap-2 bg-white text-black py-3.5 rounded-full font-bold text-sm hover:bg-white/90 transition-colors shadow-lg">
                        <Play className="w-4 h-4 fill-black" />
                        Watch Trailer
                    </button>
                </div>

                {/* Right Column: Details Area */}
                <div className="md:w-3/5 p-6 md:p-10 flex flex-col">

                    {/* Top Row: Tags & Actions */}
                    <div className="flex items-start justify-between w-full mb-4">
                        <div className="flex gap-2">
                            <span className="px-2 py-1 rounded bg-white/10 text-white/70 text-[10px] font-bold tracking-wider">MOVIE</span>
                            <span className="px-2 py-1 rounded bg-white/10 text-white/70 text-[10px] font-bold tracking-wider">PG-13</span>
                        </div>
                        <div className="flex items-center gap-4 text-white/50">
                            <button className="hover:text-white transition-colors" title="Share"><Share2 className="w-5 h-5" /></button>
                            <button className="hover:text-primary transition-colors" title="Save"><Heart className="w-5 h-5" /></button>
                            <div className="w-px h-5 bg-white/10 mx-1"></div>
                            <button onClick={onClose} className="hover:text-white transition-colors p-1" title="Close"><X className="w-5 h-5" /></button>
                        </div>
                    </div>

                    {/* Movie Info */}
                    <h2 className="text-4xl lg:text-[40px] font-bold text-white tracking-tight mb-4">Inception</h2>

                    <div className="flex items-center gap-4 text-sm font-medium text-text-secondary mb-8">
                        <div className="flex items-center gap-1.5 text-yellow-500">
                            <Star className="w-4 h-4 fill-yellow-500" />
                            <span>8.8</span>
                        </div>
                        <span>2010</span>
                        <span>2h 28m</span>
                        <span>Sci-Fi, Action</span>
                    </div>

                    <p className="text-white/70 text-sm leading-relaxed mb-10">
                        A thief who steals corporate secrets through the use of dream-sharing technology is given the inverse task of planting an idea into the mind of a C.E.O. but his tragic past may doom the project and his team to disaster.
                    </p>

                    {/* Controls Row */}
                    <div className="grid grid-cols-2 gap-8 mb-auto">
                        {/* Priority */}
                        <div>
                            <label className="block text-[10px] font-bold text-text-secondary tracking-wider mb-3 uppercase">Priority</label>
                            <div className="flex items-center gap-1.5 p-1 bg-background-dark rounded-xl w-fit border border-white/5">
                                {[1, 2, 3, 4, 5].map((num) => (
                                    <button
                                        key={num}
                                        className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold transition-all ${num === 1
                                            ? 'text-primary bg-primary/10 shadow-sm'
                                            : 'text-text-secondary hover:text-white hover:bg-white/5'
                                            }`}
                                    >
                                        {num}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Status */}
                        <div>
                            <label className="block text-[10px] font-bold text-text-secondary tracking-wider mb-3 uppercase">Status</label>
                            <button className="w-full flex items-center justify-between bg-background-dark border border-white/5 rounded-xl px-4 py-2.5 text-sm font-medium text-white/90 hover:bg-surface-hover transition-colors">
                                Plan to Watch
                                <ChevronDown className="w-4 h-4 text-text-secondary" />
                            </button>
                        </div>
                    </div>

                    {/* Bottom Row - Social / Upvotes */}
                    <div className="flex items-center justify-between mt-10 pt-6 border-t border-white/5">
                        <div className="flex -space-x-2">
                            <div className="w-8 h-8 rounded-full bg-red-500 flex items-center justify-center text-xs font-bold text-white ring-2 ring-surface-dark z-30 shadow-md">N</div>
                            <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-xs font-bold text-white ring-2 ring-surface-dark z-20 shadow-md">P</div>
                            <button className="h-8 px-3 rounded-full bg-white/10 flex items-center justify-center text-xs font-medium text-white/70 ring-2 ring-surface-dark hover:bg-white/20 transition-colors z-10 shadow-md">
                                +2 More
                            </button>
                        </div>

                        <button className="flex items-center gap-2 text-primary hover:text-primary-dark transition-colors font-bold text-sm bg-primary/10 px-4 py-2 rounded-full">
                            <ThumbsUp className="w-4 h-4 fill-primary" />
                            Upvote (1.2k)
                        </button>
                    </div>

                </div>
            </div>
        </div>
    );
}
