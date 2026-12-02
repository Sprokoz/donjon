import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { soundEngine } from '../game/soundEngine';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, isInIframe, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    soundEngine.unlock();
    soundEngine.playUiClick();
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`min-h-[36px] px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
          isInstallable
            ? 'bg-emerald-500/20 hover:bg-emerald-500/30 border-emerald-400/60 text-emerald-200'
            : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/15 hover:border-white/30 text-slate-200'
        }`}
        title="Download Dungeon Bouncer to play offline"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span className={compact ? 'hidden sm:inline' : ''}>
          {isInstallable ? 'Install App' : 'Download'}
        </span>
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-xl bg-[#0d0f17] border border-white/15 p-5 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-emerald-500/15 text-emerald-300 shrink-0">
                  <Smartphone className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-souls text-sm font-bold text-stone-100 tracking-wide">
                    Download Dungeon Bouncer
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Install to play Solo &amp; 2P Local completely offline
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <div className="rounded-lg bg-black/45 border border-white/10 p-3.5 text-xs text-slate-300 space-y-2 leading-relaxed">
                <p className="font-semibold text-stone-100">On iPhone / iPad (Safari):</p>
                <p>1. Open the game directly in Safari (outside any preview frame).</p>
                <p>
                  2. Tap the <strong className="text-white">Share</strong> button at the bottom or top toolbar.
                </p>
                <p>
                  3. Scroll down and tap <strong className="text-white">Add to Home Screen</strong>.
                </p>
              </div>
            ) : (
              <div className="rounded-lg bg-black/45 border border-white/10 p-3.5 text-xs text-slate-300 space-y-2 leading-relaxed">
                {isInIframe && (
                  <p className="text-amber-300 font-medium">
                    Your browser hides the app installer inside an embedded preview frame. Open the app URL directly in its own browser tab first.
                  </p>
                )}
                <p>
                  <strong className="text-stone-100">Desktop (Chrome / Edge):</strong> Click the{' '}
                  <strong className="text-emerald-300">Install</strong> icon in the right side of the address bar (or Menu &rarr; Install Dungeon Bouncer).
                </p>
                <p>
                  <strong className="text-stone-100">Android (Chrome):</strong> Tap Menu (<strong className="text-white">&#8942;</strong>) &rarr;{' '}
                  <strong className="text-emerald-300">Install app</strong> / Add to Home screen.
                </p>
              </div>
            )}

            <p className="text-[11px] text-slate-400 leading-relaxed">
              Once installed, Solo and 2P Local modes launch and save Souls &amp; gear offline. Wi-Fi / internet is only needed for Online Co-op and Cloud Sync.
            </p>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 rounded-lg bg-stone-100 hover:bg-amber-200 text-stone-950 text-xs font-semibold cursor-pointer transition-colors"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-3 left-3 z-40 flex items-center gap-2 rounded-lg bg-amber-950/95 border border-amber-500/60 px-3 py-1.5 text-[11px] font-medium text-amber-200 shadow-lg pointer-events-none">
      <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
      <span>Offline Mode — Solo &amp; 2P Local Ready</span>
    </div>
  );
};
