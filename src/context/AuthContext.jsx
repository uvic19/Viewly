import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext({})

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        let mounted = true;

        // Safety timeout: stop loading after 10s if Supabase hasn't responded
        const timeout = setTimeout(() => {
            if (mounted && loading) {
                console.warn('Auth check timed out. Proceeding as unauthenticated.');
                setLoading(false);
            }
        }, 10000);

        // Check active sessions and sets the user
        supabase.auth.getSession()
            .then(({ data: { session } }) => {
                if (mounted) {
                    setUser(session?.user ?? null)
                    setLoading(false)
                }
            })
            .catch(error => {
                console.error('Error checking auth session:', error);
                if (mounted) setLoading(false);
            })
            .finally(() => clearTimeout(timeout));

        // Listen for changes on auth state
        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            if (mounted) {
                setUser(session?.user ?? null)
                setLoading(false)
            }
        })

        return () => {
            mounted = false;
            clearTimeout(timeout);
            subscription.unsubscribe();
        }
    }, [])

    const signInWithGoogle = () => {
        return supabase.auth.signInWithOAuth({
            provider: 'google',
            options: {
                redirectTo: window.location.origin
            }
        })
    }

    const signOut = () => {
        return supabase.auth.signOut()
    }

    const value = {
        signInWithGoogle,
        signOut,
        user,
        loading
    }

    return (
        <AuthContext.Provider value={value}>
            {!loading && children}
        </AuthContext.Provider>
    )
}

export function useAuth() {
    return useContext(AuthContext)
}
