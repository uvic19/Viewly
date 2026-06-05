import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Home, ArrowLeft, Ghost, Search, Film } from 'lucide-react';

export default function NotFound() {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen flex flex-col items-center justify-center px-6 pb-6 pt-28 md:pt-32 text-center space-y-8 bg-background-dark relative overflow-hidden">
            {/* Background elements */}
            <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-[120px] animate-pulse"></div>
            <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-indigo-500/10 rounded-full blur-[150px] animate-pulse duration-5000"></div>

            <div className="relative z-10 space-y-6">
                <div className="relative">
                    <h1 className="text-[150px] md:text-[220px] font-black leading-none tracking-tighter text-white/5 italic select-none">
                        404
                    </h1>
                    <div className="absolute inset-0 flex items-center justify-center">
                        <div className="relative">
                            <Ghost className="w-24 h-24 md:w-32 md:h-32 text-primary animate-bounce duration-3000" />
                            <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 w-12 h-2 bg-black/40 rounded-full blur-sm scale-x-150 animate-pulse"></div>
                        </div>
                    </div>
                </div>

                <div className="space-y-3">
                    <h2 className="text-3xl md:text-5xl font-black text-white italic uppercase tracking-tight">
                        Warped into the Void
                    </h2>
                    <p className="text-text-secondary text-lg font-medium max-w-sm mx-auto leading-relaxed">
                        The page you're looking for has drifted into another timeline. Let's get you back to the cinema.
                    </p>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
                    <button
                        onClick={() => navigate('/')}
                        className="w-full sm:w-auto flex items-center justify-center gap-3 rounded-2xl bg-primary px-8 py-4 text-lg font-black text-white shadow-xl shadow-primary/25 transition-all hover:bg-primary-dark hover:scale-[1.05] active:scale-[0.95]"
                    >
                        <Home className="w-5 h-5" />
                        Go Home
                    </button>
                    <button
                        onClick={() => navigate(-1)}
                        className="w-full sm:w-auto flex items-center justify-center gap-3 rounded-2xl bg-white/5 backdrop-blur-md border border-white/10 px-8 py-4 text-lg font-black text-white transition-all hover:bg-white/10 hover:scale-[1.05] active:scale-[0.95]"
                    >
                        <ArrowLeft className="w-5 h-5" />
                        Go Back
                    </button>
                </div>
            </div>

            {/* Floating Icons decoration */}
            <div className="absolute top-1/2 left-10 md:left-40 -translate-y-1/2 text-white/5 animate-in slide-in-from-left duration-1000">
                <Film className="w-20 h-20 -rotate-12" />
            </div>
            <div className="absolute top-1/2 right-10 md:right-40 -translate-y-1/2 text-white/5 animate-in slide-in-from-right duration-1000">
                <Search className="w-20 h-20 rotate-12" />
            </div>
        </div>
    );
}
