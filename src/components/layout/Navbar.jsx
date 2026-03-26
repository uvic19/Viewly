import { useState, useRef, useEffect } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Film, LogOut, Search, X, User } from 'lucide-react'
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
        <nav className="sticky top-0 z-50 w-full border-b border-white/5 bg-background-dark/80 backdrop-blur-md pt-safe">
            <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between px-4 md:px-6">
                <div className="flex items-center gap-4 md:gap-8 flex-1 min-w-0">
                    <Link className="flex items-center gap-2 transition-opacity hover:opacity-80 shrink-0" to="/">
                        <Film className="w-8 h-8 text-primary" strokeWidth={1} />
                        <span className="text-xl font-bold text-white tracking-tight hidden xs:block">Viewly</span>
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
                            className={({ isActive }) => `text-sm transition-all duration-300 hover:text-white hover:scale-110 ${isActive ? 'font-black text-white' : 'font-medium text-text-secondary'}`}
                        >
                            Home
                        </NavLink>
                        <NavLink
                            to="/explore"
                            className={({ isActive }) => `text-sm transition-all duration-300 hover:text-white hover:scale-110 ${isActive ? 'font-black text-white' : 'font-medium text-text-secondary'}`}
                        >
                            Explore
                        </NavLink>
                        <NavLink
                            to="/library"
                            className={({ isActive }) => `text-sm transition-all duration-300 hover:text-white hover:scale-110 ${isActive ? 'font-black text-white' : 'font-medium text-text-secondary'}`}
                        >
                            My Lists
                        </NavLink>
                        <NavLink
                            to="/rooms"
                            className={({ isActive }) => `text-sm transition-all duration-300 hover:text-white hover:scale-110 ${isActive ? 'font-black text-white' : 'font-medium text-text-secondary'}`}
                        >
                            Friends
                        </NavLink>
                    </div>

                    <div className="flex items-center gap-3">
                        {/* Mobile Search Toggle */}
                        <div className="sm:hidden">
                            <button
                                className="p-2 text-text-secondary hover:text-white transition-colors"
                                onClick={() => setIsSearchOpen(!isSearchOpen)}
                            >
                                {isSearchOpen ? <X className="w-6 h-6 text-primary" /> : <Search className="w-6 h-6" />}
                            </button>
                        </div>
                        {user ? (
                            <div className="relative group cursor-pointer" ref={menuRef}>
                                <div
                                    className="h-9 w-9 rounded-full bg-linear-to-tr from-blue-500 to-cyan-400 p-[2px]"
                                    onClick={() => setShowProfileMenu(!showProfileMenu)}
                                >
                                    <div
                                        className="h-full w-full rounded-full bg-background-dark bg-cover bg-center"
                                        style={{ backgroundImage: user.user_metadata?.avatar_url ? `url('${user.user_metadata.avatar_url}')` : "url('https://lh3.googleusercontent.com/aida-public/AB6AXuD22UXa19q6juUhroXWi_6zBno1_1FHxRSiNxyIvuIBkWLqyPTVXof8d8ZnFRdNIhOWuMB5255CaywncSnoJHABt_nrcSuEYPl4w8brssS5B_ks3-Ix4EXOT7VugKhnpIqj7GRYDn-GpbT2gjjoUfP9FZvnwkeyKF2WeduJTjWixbkkSJOsKW_WdhEZHMv6TjblX8HM7ETy6ZuPyo05taJ0IdHFzu1rnbxIxQWYKHLB0xUXNHLiFj_ciM0dRaHSpHOEprComYhRub4')" }}
                                    ></div>
                                </div>
                                {showProfileMenu && (
                                    <div className="absolute right-0 mt-3 w-48 rounded-xl shadow-2xl bg-surface-dark backdrop-blur-md border border-white/10 py-1 z-50 overflow-hidden transform opacity-100 scale-100 transition-all duration-200">
                                        <Link
                                            to="/profile"
                                            onClick={() => setShowProfileMenu(false)}
                                            className="w-full flex items-center gap-3 px-4 py-3 text-sm text-text-secondary font-medium hover:text-white hover:bg-white/5 transition-colors border-b border-white/5"
                                        >
                                            <User className="w-4 h-4" />
                                            Profile & Stats
                                        </Link>
                                        <button
                                            onClick={() => {
                                                setShowProfileMenu(false);
                                                signOut();
                                            }}
                                            className="w-full flex items-center gap-3 px-4 py-3 text-sm text-red-500 font-medium hover:bg-white/5 transition-colors"
                                        >
                                            <LogOut className="w-4 h-4" />
                                            Sign Out
                                        </button>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <Link to="/login" className="rounded-full bg-primary px-6 py-2 text-sm font-bold text-white transition-all hover:bg-primary-dark hover:shadow-lg hover:shadow-primary/20">
                                Sign In
                            </Link>
                        )}
                    </div>
                </div>
            </div>
            {/* Mobile Search Overlay */}
            {isSearchOpen && (
                <div className="fixed inset-x-0 top-16 z-140 bg-background-dark/95 backdrop-blur-xl border-b border-white/10 p-4 animate-in slide-in-from-top duration-300 sm:hidden">
                    <SearchBar onSelect={() => setIsSearchOpen(false)} />
                </div>
            )}
        </nav>
    )
}
