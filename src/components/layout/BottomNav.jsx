import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, List, Users, Compass } from 'lucide-react';

export default function BottomNav() {
    return (
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-100 bg-background-dark/80 backdrop-blur-xl border-t border-white/5 pb-safe">
            <div className="flex items-center justify-around h-16">
                <NavLink
                    to="/"
                    end
                    className={({ isActive }) => `flex flex-col items-center justify-center gap-1 w-full h-full transition-all duration-300 ${isActive ? 'text-primary' : 'text-text-secondary hover:text-white'}`}
                >
                    <Home className="w-6 h-6" />
                    <span className="text-[10px] font-bold uppercase tracking-widest">Home</span>
                    <div className="absolute top-0 w-8 h-1 bg-primary rounded-full transition-all opacity-0 scale-x-0" />
                </NavLink>

                <NavLink
                    to="/explore"
                    className={({ isActive }) => `flex flex-col items-center justify-center gap-1 w-full h-full transition-all duration-300 ${isActive ? 'text-primary' : 'text-text-secondary hover:text-white'}`}
                >
                    <Compass className="w-6 h-6" />
                    <span className="text-[10px] font-bold uppercase tracking-widest">Explore</span>
                </NavLink>

                <NavLink
                    to="/library"
                    className={({ isActive }) => `flex flex-col items-center justify-center gap-1 w-full h-full transition-all duration-300 ${isActive ? 'text-primary' : 'text-text-secondary hover:text-white'}`}
                >
                    <List className="w-6 h-6" />
                    <span className="text-[10px] font-bold uppercase tracking-widest">My Lists</span>
                </NavLink>

                <NavLink
                    to="/rooms"
                    className={({ isActive }) => `flex flex-col items-center justify-center gap-1 w-full h-full transition-all duration-300 ${isActive ? 'text-primary' : 'text-text-secondary hover:text-white'}`}
                >
                    <Users className="w-6 h-6" />
                    <span className="text-[10px] font-bold uppercase tracking-widest">Friends</span>
                </NavLink>
            </div>
        </nav>
    );
}
