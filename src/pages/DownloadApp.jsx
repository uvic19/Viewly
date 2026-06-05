import React, { useState, useEffect } from 'react';
import { Download, Smartphone, CheckCircle, Info } from 'lucide-react';

export default function DownloadApp() {
  const [isInstallable, setIsInstallable] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    // Check if the app is already installed
    if (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone) {
      setIsInstalled(true);
    }
    
    // Check if deferredPrompt is available
    if (window.deferredPrompt) {
      setIsInstallable(true);
    }

    // Listen for the event in case it fires after the component mounts
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      window.deferredPrompt = e;
      setIsInstallable(true);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setIsInstallable(false);
      window.deferredPrompt = null;
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstall = async () => {
    const promptEvent = window.deferredPrompt;
    if (!promptEvent) return;

    promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    
    if (outcome === 'accepted') {
      window.deferredPrompt = null;
      setIsInstallable(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] px-4 fade-in max-w-4xl mx-auto pb-12 pt-28 md:pt-32">
      <div className="bg-surface-dark border border-white/5 rounded-3xl p-8 md:p-12 shadow-2xl backdrop-blur-md w-full max-w-2xl text-center relative overflow-hidden">
        {/* Decorative background elements */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
          <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-primary/10 blur-[100px] rounded-full"></div>
          <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-primary/10 blur-[100px] rounded-full"></div>
        </div>

        <div className="relative z-10">
          <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-8 border border-primary/20">
            <Smartphone className="w-12 h-12 text-primary" />
          </div>

          <h1 className="text-3xl md:text-4xl font-extrabold mb-4 text-white">
            Get the Viewly App
          </h1>
          
          <p className="text-text-secondary text-lg mb-10 max-w-lg mx-auto leading-relaxed">
            Install Viewly on your device for a faster, full-screen experience. Keep track of your favorite movies and TV shows anytime, anywhere.
          </p>

          {isInstalled ? (
            <div className="bg-green-500/10 border border-green-500/20 rounded-2xl p-6 flex flex-col items-center gap-3">
              <CheckCircle className="w-8 h-8 text-green-400" />
              <div>
                <h3 className="text-green-400 font-bold text-lg">App Installed</h3>
                <p className="text-green-400/80 text-sm">You are already using or have installed the Viewly app.</p>
              </div>
            </div>
          ) : isInstallable ? (
            <button
              onClick={handleInstall}
              className="group relative inline-flex items-center justify-center px-8 py-4 font-bold text-white transition-all duration-300 bg-primary rounded-full hover:bg-primary/90 hover:scale-105 hover:shadow-[0_0_20px_rgba(59,130,246,0.4)] active:scale-95"
            >
              <Download className="w-5 h-5 mr-2 animate-bounce" />
              Download App
            </button>
          ) : (
            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 text-left">
              <div className="flex items-start gap-3 mb-4">
                <Info className="w-6 h-6 text-primary shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-white font-bold mb-1">How to install manually</h3>
                  <p className="text-text-secondary text-sm">
                    It looks like your browser doesn't support direct installation or you've already dismissed the prompt. You can still install the app manually:
                  </p>
                </div>
              </div>
              
              <ul className="text-sm text-text-secondary space-y-3 list-disc list-inside ml-2">
                <li><strong>iOS (Safari):</strong> Tap the Share button <span className="inline-block px-1.5 py-0.5 bg-white/10 rounded">⍐</span> and select "Add to Home Screen".</li>
                <li><strong>Android (Chrome):</strong> Tap the Menu button <span className="inline-block px-1.5 py-0.5 bg-white/10 rounded">⋮</span> and select "Install app" or "Add to Home screen".</li>
                <li><strong>Desktop (Chrome/Edge):</strong> Look for the install icon <span className="inline-block px-1.5 py-0.5 bg-white/10 rounded">⤓</span> in the right side of the address bar.</li>
              </ul>
            </div>
          )}

          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 text-center text-sm">
            <div className="p-4 bg-white/5 rounded-xl border border-white/5">
              <h4 className="font-bold text-white mb-1">Instant Access</h4>
              <p className="text-text-secondary text-xs">Launch Viewly directly from your home screen</p>
            </div>
            <div className="p-4 bg-white/5 rounded-xl border border-white/5">
              <h4 className="font-bold text-white mb-1">Full Screen</h4>
              <p className="text-text-secondary text-xs">Enjoy an immersive, app-like experience without browser bars</p>
            </div>
            <div className="p-4 bg-white/5 rounded-xl border border-white/5">
              <h4 className="font-bold text-white mb-1">Fast & Light</h4>
              <p className="text-text-secondary text-xs">Loads instantly and takes up almost zero storage space</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
