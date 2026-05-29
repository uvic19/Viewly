import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Home, List, Users, Compass, Download } from 'lucide-react';

export default function BottomNav() {
    const navigate = useNavigate();

    const handleInstallClick = (e) => {
        e.preventDefault();
        if (window.deferredPrompt) {
            window.deferredPrompt.prompt();
            window.deferredPrompt.userChoice.then((choiceResult) => {
                if (choiceResult.outcome === 'accepted') {
                    console.log('User accepted the install prompt');
                } else {
                    console.log('User dismissed the install prompt');
                }
                window.deferredPrompt = null;
            });
        } else {
            navigate('/download');
        }
    };

    return (
        <nav className="lg:hidden fixed bottom-6 left-4 right-4 z-[100] glass-panel rounded-[2rem] shadow-2xl pb-safe">
            <div className="flex items-center justify-around h-[4.5rem] px-2">
                <NavLink
                    to="/"
                    end
                    className={({ isActive }) => `flex flex-col items-center justify-center gap-1.5 w-full h-full transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${isActive ? 'text-white scale-110' : 'text-text-secondary hover:text-white'}`}
                >
                    <Home className="w-[22px] h-[22px]" strokeWidth={1.5} />
                    <span className="text-[9px] font-black uppercase tracking-[0.2em] opacity-80">Home</span>
                </NavLink>

                <NavLink
                    to="/explore"
                    className={({ isActive }) => `flex flex-col items-center justify-center gap-1.5 w-full h-full transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${isActive ? 'text-white scale-110' : 'text-text-secondary hover:text-white'}`}
                >
                    <Compass className="w-[22px] h-[22px]" strokeWidth={1.5} />
                    <span className="text-[9px] font-black uppercase tracking-[0.2em] opacity-80">Explore</span>
                </NavLink>

                <NavLink
                    to="/library"
                    className={({ isActive }) => `flex flex-col items-center justify-center gap-1.5 w-full h-full transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${isActive ? 'text-white scale-110' : 'text-text-secondary hover:text-white'}`}
                >
                    <List className="w-[22px] h-[22px]" strokeWidth={1.5} />
                    <span className="text-[9px] font-black uppercase tracking-[0.2em] opacity-80">Lists</span>
                </NavLink>

                <NavLink
                    to="/rooms"
                    className={({ isActive }) => `flex flex-col items-center justify-center gap-1.5 w-full h-full transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${isActive ? 'text-white scale-110' : 'text-text-secondary hover:text-white'}`}
                >
                    <Users className="w-[22px] h-[22px]" strokeWidth={1.5} />
                    <span className="text-[9px] font-black uppercase tracking-[0.2em] opacity-80">Friends</span>
                </NavLink>

                <button
                    onClick={handleInstallClick}
                    className="flex flex-col items-center justify-center gap-1.5 w-full h-full transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] text-text-secondary hover:text-white"
                >
                    <Download className="w-[22px] h-[22px]" strokeWidth={1.5} />
                    <span className="text-[9px] font-black uppercase tracking-[0.2em] opacity-80">App</span>
                </button>
            </div>
        </nav>
    );
}
