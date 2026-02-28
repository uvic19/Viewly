import React, { useState, useEffect } from 'react'
import { Plus, List as ListIcon, Play, Star, Clock, Trash2, ArrowRight, Dices } from 'lucide-react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import MovieRouletteModal from '../components/shared/MovieRouletteModal'

const DEFAULT_COLLECTIONS = [
    { id: 'plan_to_watch', name: 'Watchlist', icon: Clock, color: 'text-indigo-500 bg-indigo-500/20 border-indigo-500/30' },
    { id: 'watched', name: 'Watched', icon: Play, color: 'text-green-500 bg-green-500/20 border-green-500/30' },
    { id: 'favorite', name: 'Favorites', icon: Star, color: 'text-rose-500 bg-rose-500/20 border-rose-500/30' },
]

export default function Library() {
    const { user } = useAuth()
    const [customLists, setCustomLists] = useState([])
    const [isLoading, setIsLoading] = useState(true)
    const [isRouletteOpen, setIsRouletteOpen] = useState(false)

    // Used for creation
    const [isCreatingList, setIsCreatingList] = useState(false)
    const [newListName, setNewListName] = useState('')

    useEffect(() => {
        if (!user) return;

        const fetchLists = async () => {
            setIsLoading(true)
            try {
                const { data, error } = await supabase
                    .from('custom_lists')
                    .select('*, custom_list_items(count)')
                    .eq('user_id', user.id)
                    .order('created_at', { ascending: false })

                if (error) throw error
                setCustomLists(data || [])
            } catch (err) {
                console.error('Error fetching lists:', err)
            } finally {
                setIsLoading(false)
            }
        }

        fetchLists()
    }, [user])

    const handleCreateList = async (e) => {
        e.preventDefault()
        if (!newListName.trim() || !user) return;

        setIsCreatingList(true)
        try {
            const { data, error } = await supabase
                .from('custom_lists')
                .insert([{ user_id: user.id, name: newListName.trim() }])
                .select('*, custom_list_items(count)')
                .single()

            if (error) throw error
            setCustomLists([data, ...customLists])
            setNewListName('')
        } catch (err) {
            console.error('Failed to create list:', err)
        } finally {
            setIsCreatingList(false)
        }
    }

    const handleDeleteList = async (e, id) => {
        e.preventDefault()
        e.stopPropagation()
        if (!confirm('Are you sure you want to delete this list?')) return;

        try {
            await supabase.from('custom_lists').delete().eq('id', id)
            setCustomLists(customLists.filter(list => list.id !== id))
        } catch (err) {
            console.error('Failed to delete list:', err)
        }
    }

    if (!user) {
        return (
            <div className="flex flex-col items-center justify-center py-20">
                <h2 className="text-2xl font-bold text-white">Please sign in to view your library</h2>
            </div>
        )
    }

    return (
        <div className="flex-1 w-full max-w-[1440px] px-4 py-8 md:px-10 lg:px-16 mx-auto space-y-12">
            {/* Header */}
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                <div className="flex flex-col gap-2">
                    <h1 className="text-4xl font-black tracking-tight text-white mb-2">My Lists</h1>
                    <p className="text-text-secondary font-medium">Manage your collections and watchlists</p>
                </div>

                <button
                    onClick={() => setIsRouletteOpen(true)}
                    className="group relative overflow-hidden rounded-2xl bg-primary/10 hover:bg-primary border border-primary/30 hover:border-primary px-5 py-3 sm:px-6 sm:py-4 shadow-primary/10 hover:shadow-primary/30 transition-all hover:-translate-y-1 flex items-center justify-center gap-3 w-full sm:w-auto"
                >
                    <Dices className="w-5 h-5 sm:w-6 sm:h-6 text-primary group-hover:text-white transition-colors" />
                    <span className="font-black text-primary group-hover:text-white transition-colors text-base sm:text-lg tracking-wide uppercase">Random Pick</span>
                </button>
            </div>

            <MovieRouletteModal isOpen={isRouletteOpen} onClose={() => setIsRouletteOpen(false)} />

            {/* Default Collections */}
            <section className="space-y-6">
                <h2 className="text-xl font-bold text-white uppercase tracking-wider">Default Collections</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {DEFAULT_COLLECTIONS.map((list) => (
                        <Link
                            key={list.id}
                            to={`/library/${list.id}`}
                            className="group relative overflow-hidden rounded-3xl p-6 bg-surface-dark border border-white/5 hover:border-white/20 transition-all flex items-center justify-between hover:bg-surface-hover hover:-translate-y-1 hover:shadow-2xl shadow-black/50"
                        >
                            <div className="flex items-center gap-5">
                                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center border ${list.color}`}>
                                    <list.icon className="w-6 h-6" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold text-white group-hover:text-primary transition-colors">{list.name}</h3>
                                    <p className="text-sm font-medium text-text-secondary">View items</p>
                                </div>
                            </div>
                            <ArrowRight className="w-5 h-5 text-white/20 group-hover:text-primary group-hover:translate-x-1 transition-all" />
                        </Link>
                    ))}
                </div>
            </section>

            {/* Custom Collections */}
            <section className="space-y-6 pt-6 border-t border-white/5">
                <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                    <h2 className="text-xl font-bold text-white uppercase tracking-wider">Custom Lists</h2>

                    {/* Create List Form */}
                    <form onSubmit={handleCreateList} className="flex items-center gap-2 w-full sm:w-auto">
                        <input
                            type="text"
                            placeholder="New list name..."
                            value={newListName}
                            onChange={(e) => setNewListName(e.target.value)}
                            className="bg-surface-dark border border-white/10 rounded-xl px-4 py-2.5 text-sm font-medium text-white placeholder:text-white/40 focus:outline-none focus:border-primary/50 focus:bg-white/5 transition-all flex-1 sm:w-64"
                        />
                        <button
                            type="submit"
                            disabled={!newListName.trim() || isCreatingList}
                            className="flex items-center justify-center bg-primary hover:bg-primary/80 text-white rounded-xl p-2.5 transition-colors disabled:opacity-50 shrink-0"
                        >
                            <Plus className="w-5 h-5" />
                        </button>
                    </form>
                </div>

                {isLoading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {[...Array(3)].map((_, i) => (
                            <div key={`skeleton-${i}`} className="animate-pulse bg-white/5 border border-white/10 rounded-3xl p-6 flex items-center gap-5">
                                <div className="w-14 h-14 rounded-2xl bg-white/10 shrink-0"></div>
                                <div className="space-y-2 flex-1">
                                    <div className="h-5 w-3/4 bg-white/10 rounded-md"></div>
                                    <div className="h-4 w-1/3 bg-white/5 rounded-md"></div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : customLists.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {customLists.map((list) => (
                            <Link
                                key={list.id}
                                to={`/library/${list.id}`}
                                className="group relative overflow-hidden rounded-3xl p-6 bg-surface-dark border border-white/5 hover:border-primary/30 transition-all flex items-center justify-between hover:bg-surface-hover hover:-translate-y-1 hover:shadow-2xl shadow-black/50"
                            >
                                <div className="flex items-center gap-5">
                                    <div className="w-14 h-14 rounded-2xl flex items-center justify-center border border-primary/30 bg-primary/10 text-primary">
                                        <ListIcon className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-bold text-white group-hover:text-primary transition-colors line-clamp-1">{list.name}</h3>
                                        <p className="text-sm font-medium text-text-secondary">
                                            {list.custom_list_items?.[0]?.count || 0} items
                                        </p>
                                    </div>
                                </div>

                                <button
                                    onClick={(e) => handleDeleteList(e, list.id)}
                                    className="p-2 rounded-xl text-white/20 hover:text-red-500 hover:bg-red-500/10 transition-colors opacity-0 group-hover:opacity-100"
                                    title="Delete list"
                                >
                                    <Trash2 className="w-5 h-5" />
                                </button>
                            </Link>
                        ))}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center py-20 bg-surface-dark rounded-3xl border border-white/5 border-dashed">
                        <ListIcon className="w-12 h-12 text-white/20 mb-4" />
                        <h3 className="text-lg font-bold text-white mb-2">No custom lists yet</h3>
                        <p className="text-text-secondary text-sm">Create a list above to organize your movies and shows.</p>
                    </div>
                )}
            </section>
        </div>
    )
}
