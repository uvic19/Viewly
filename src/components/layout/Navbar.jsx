import { useState, useRef, useEffect } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Film, LogOut, Search, X, User, Download, ChevronDown } from 'lucide-react'
import SearchBar from './SearchBar'
import { useAuth } from '../../context/AuthContext'

export default function Navbar() {
    const { user, signOut } = useAuth()
    const [showProfileMenu, setShowProfileMenu] = useState(false)
    const [isSearchOpen, setIsSearchOpen] = useState(false)
    const menuRef = useRef(null)

    useEffect(() => {
        function handleClickOutside(event) {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                setShowProfileMenu(false)
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    return (
        <nav className="fixed top-4 md:top-6 left-1/2 -translate-x-1/2 z-[100] w-[95%] max-w-[1400px] glass-panel rounded-[2rem] pt-safe shadow-2xl transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)]">
            <div className="mx-auto flex h-[4.5rem] items-center justify-between px-6 md:px-8">
                <div className="flex items-center gap-6 flex-1 min-w-0">
                    <Link className="flex items-center gap-3 transition-transform duration-500 hover:scale-105 shrink-0 group" to="/">
                        <div className="w-10 h-10 rounded-[1.2rem] bg-white/[0.05] border border-white/10 flex items-center justify-center group-hover:bg-white/[0.1] transition-colors">
                            <Film className="w-5 h-5 text-white" strokeWidth={1.5} />
                        </div>
                        <span className="text-xl font-black text-white tracking-tighter hidden xs:block uppercase italic">Viewly</span>
                    </Link>

                    <div className="hidden sm:block flex-1 max-w-2xl">
                        <SearchBar />
                    </div>
                </div>

                <div className="flex items-center gap-4 md:gap-8 ml-4">
                    <div className="hidden lg:flex items-center gap-8">
                        <NavLink
                            to="/"
                            end
                            className={({ isActive }) => `text-[13px] uppercase tracking-[0.1em] transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:text-white ${isActive ? 'font-black text-white' : 'font-medium text-text-secondary'}`}
                        >
                            Home
                        </NavLink>
                        <NavLink
                            to="/explore"
                            className={({ isActive }) => `text-[13px] uppercase tracking-[0.1em] transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:text-white ${isActive ? 'font-black text-white' : 'font-medium text-text-secondary'}`}
                        >
                            Explore
                        </NavLink>
                        <NavLink
                            to="/library"
                            className={({ isActive }) => `text-[13px] uppercase tracking-[0.1em] transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:text-white ${isActive ? 'font-black text-white' : 'font-medium text-text-secondary'}`}
                        >
                            Lists
                        </NavLink>
                        <NavLink
                            to="/rooms"
                            className={({ isActive }) => `text-[13px] uppercase tracking-[0.1em] transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:text-white ${isActive ? 'font-black text-white' : 'font-medium text-text-secondary'}`}
                        >
                            Friends
                        </NavLink>
                    </div>

                    <div className="flex items-center gap-3">
                        {/* Mobile Search Toggle */}
                        <div className="sm:hidden">
                            <button
                                className="w-10 h-10 rounded-full flex items-center justify-center bg-white/[0.05] border border-white/10 text-text-secondary hover:text-white transition-all active:scale-[0.95]"
                                onClick={() => setIsSearchOpen(!isSearchOpen)}
                            >
                                {isSearchOpen ? <X className="w-5 h-5 text-white" strokeWidth={1.5} /> : <Search className="w-5 h-5" strokeWidth={1.5} />}
                            </button>
                        </div>
                        
                        <Link 
                            to="/download" 
                            onClick={async (e) => {
                                if (window.deferredPrompt) {
                                    e.preventDefault();
                                    window.deferredPrompt.prompt();
                                    const { outcome } = await window.deferredPrompt.userChoice;
                                    if (outcome === 'accepted') {
                                        window.deferredPrompt = null;
                                    }
                                }
                            }}
                            className="hidden lg:flex items-center gap-2 text-xs font-black uppercase tracking-[0.1em] text-black bg-white px-5 py-2.5 rounded-full hover:bg-gray-200 transition-all duration-500 active:scale-[0.98] mr-2"
                        >
                            <Download className="w-4 h-4" strokeWidth={2} />
                            App
                        </Link>

                        {user ? (
                            <div className="relative group cursor-pointer" ref={menuRef}>
                                <div
                                    className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-full bg-white/[0.05] border border-white/10 hover:bg-white/[0.1] transition-colors"
                                    onClick={() => setShowProfileMenu(!showProfileMenu)}
                                >
                                    <div
                                        className="h-8 w-8 rounded-full bg-surface-dark bg-cover bg-center ring-1 ring-white/20"
                                        style={{ backgroundImage: user.user_metadata?.avatar_url ? `url('${user.user_metadata.avatar_url}')` : "url('https://lh3.googleusercontent.com/aida-public/AB6AXuD22UXa19q6juUhroXWi_6zBno1_1FHxRSiNxyIvuIBkWLqyPTVXof8d8ZnFRdNIhOWuMB5255CaywncSnoJHABt_nrcSuEYPl4w8brssS5B_ks3-Ix4EXOT7VugKhnpIqj7GRYDn-GpbT2gjjoUfP9FZvnwkeyKF2WeduJTjWixbkkSJOsKW_WdhEZHMv6TjblX8HM7ETy6ZuPyo05taJ0IdHFzu1rnbxIxQWYKHLB0xUXNHLiFj_ciM0dRaHSpHOEprComYhRub4')" }}
                                    />
                                    <ChevronDown className="w-4 h-4 text-text-secondary" strokeWidth={1.5} />
                                </div>
                                {showProfileMenu && (
                                    <div className="absolute right-0 mt-4 w-56 glass-panel py-2 z-50 overflow-hidden transform opacity-100 scale-100 transition-all duration-300 rounded-[1.5rem] shadow-2xl origin-top-right">
                                        <Link
                                            to="/profile"
                                            onClick={() => setShowProfileMenu(false)}
                                            className="w-full flex items-center gap-3 px-5 py-3 text-sm text-text-secondary font-bold uppercase tracking-wider hover:text-white hover:bg-white/5 transition-colors border-b border-white/5"
                                        >
                                            <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center"><User className="w-4 h-4" strokeWidth={1.5} /></div>
                                            Profile & Stats
                                        </Link>
                                        <Link
                                            to="/download"
                                            onClick={async (e) => {
                                                setShowProfileMenu(false);
                                                if (window.deferredPrompt) {
                                                    e.preventDefault();
                                                    window.deferredPrompt.prompt();
                                                    const { outcome } = await window.deferredPrompt.userChoice;
                                                    if (outcome === 'accepted') {
                                                        window.deferredPrompt = null;
                                                    }
                                                }
                                            }}
                                            className="w-full flex items-center gap-3 px-5 py-3 text-sm text-text-secondary font-bold uppercase tracking-wider hover:text-white hover:bg-white/5 transition-colors border-b border-white/5 lg:hidden"
                                        >
                                            <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center"><Download className="w-4 h-4" strokeWidth={1.5} /></div>
                                            Get App
                                        </Link>
                                        <button
                                            onClick={() => {
                                                setShowProfileMenu(false);
                                                signOut();
                                            }}
                                            className="w-full flex items-center gap-3 px-5 py-3 text-sm text-red-400 font-bold uppercase tracking-wider hover:bg-white/5 transition-colors"
                                        >
                                            <div className="w-8 h-8 rounded-full bg-red-400/10 flex items-center justify-center"><LogOut className="w-4 h-4" strokeWidth={1.5} /></div>
                                            Sign Out
                                        </button>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <Link to="/login" className="btn-premium">
                                Sign In
                            </Link>
                        )}
                    </div>
                </div>
            </div>
            {/* Mobile Search Overlay */}
            {isSearchOpen && (
                <div className="absolute inset-x-0 top-[110%] z-[140] glass-panel p-4 animate-in slide-in-from-top duration-300 sm:hidden rounded-[2rem]">
                    <SearchBar onSelect={() => setIsSearchOpen(false)} />
                </div>
            )}
        </nav>
    )
}

