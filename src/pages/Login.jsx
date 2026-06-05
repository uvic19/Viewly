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
        } catch (err) {
            console.error(err.message)
        }
    }

    return (
        <div className="min-h-[80vh] flex items-center justify-center px-4 pb-4 pt-28 md:pt-32 animate-in fade-in duration-700 ease-[cubic-bezier(0.32,0.72,0,1)]">
            <div className="relative w-full max-w-md glass-panel rounded-[2.5rem] p-8 sm:p-12 flex flex-col items-center overflow-hidden shadow-2xl">
                
                {/* Background Glow */}
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-32 bg-white/5 blur-[50px] rounded-full pointer-events-none"></div>

                {/* Header Section */}
                <div className="flex flex-col items-center text-center mb-10 relative z-10">
                    <div className="w-20 h-20 bg-white/5 border border-white/10 rounded-[1.5rem] flex items-center justify-center mb-8 shadow-inner shadow-white/5">
                        <Film className="w-10 h-10 text-white" strokeWidth={1.5} />
                    </div>
                    <h1 className="text-4xl sm:text-5xl font-black tracking-tighter text-white mb-4 uppercase leading-none">
                        Welcome
                    </h1>
                    <p className="text-white/50 text-sm sm:text-base font-medium leading-relaxed max-w-[280px]">
                        Track, share, and discover entertainment together.
                    </p>
                </div>

                {/* Google Login Only */}
                <button
                    onClick={handleGoogleLogin}
                    type="button"
                    className="w-full btn-premium py-4"
                >
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"></path>
                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"></path>
                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"></path>
                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"></path>
                    </svg>
                    <span className="text-[15px]">Continue with Google</span>
                </button>

                {/* Footer / Terms */}
                <div className="mt-12 text-center w-full border-t border-white/5 pt-6">
                    <p className="text-[11px] text-white/40 leading-relaxed font-medium tracking-wide">
                        By continuing, you agree to our <a className="text-white/60 hover:text-white transition-colors" href="#">Terms of Service</a> & <a className="text-white/60 hover:text-white transition-colors" href="#">Privacy Policy</a>.
                    </p>
                </div>
            </div>
        </div>
    )
}
