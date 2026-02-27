import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Film } from 'lucide-react'

export default function Login() {
    const { signInWithGoogle } = useAuth()
    const navigate = useNavigate()

    const handleGoogleLogin = async () => {
        try {
            const { error } = await signInWithGoogle()
            if (error) throw error
            // Supabase will redirect, so navigate might not be needed here 
            // but keeping for logic consistency
        } catch (err) {
            console.error(err.message)
        }
    }

    return (
        <div className="min-h-[80vh] flex items-center justify-center p-4">
            <div className="relative w-full max-w-md bg-white dark:bg-[#1c222e] rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden p-8">

                {/* Header Section */}
                <div className="flex flex-col items-center text-center mb-8">
                    <div className="w-16 h-16 bg-indigo-500/20 rounded-2xl flex items-center justify-center mb-6 text-indigo-500">
                        <Film className="w-10 h-10" strokeWidth={1.5} />
                    </div>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white mb-3">Welcome to Viewly</h1>
                    <p className="text-slate-500 dark:text-slate-400 text-base leading-relaxed max-w-[280px]">
                        Track, share, and discover entertainment together.
                    </p>
                </div>

                {/* Google Login Only */}
                <button
                    onClick={handleGoogleLogin}
                    type="button"
                    className="w-full flex items-center justify-center gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151a23] hover:bg-slate-50 dark:hover:bg-[#1c222e] h-14 transition-all group shadow-sm hover:shadow-md active:scale-[0.98]"
                >
                    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"></path>
                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"></path>
                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"></path>
                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"></path>
                    </svg>
                    <span className="text-lg font-semibold text-slate-700 dark:text-slate-200 group-hover:text-slate-900 dark:group-hover:text-white transition-colors">Continue with Google</span>
                </button>

                {/* Footer / Terms */}
                <div className="mt-10 text-center">
                    <p className="text-xs text-slate-500 dark:text-slate-500 leading-relaxed">
                        By continuing, you agree to our <a className="text-slate-700 dark:text-slate-400 hover:text-indigo-500 dark:hover:text-indigo-400 underline transition-colors" href="#">Terms of Service</a> and <a className="text-slate-700 dark:text-slate-400 hover:text-indigo-500 dark:hover:text-indigo-400 underline transition-colors" href="#">Privacy Policy</a>.
                    </p>
                </div>
            </div>
        </div>
    )
}
