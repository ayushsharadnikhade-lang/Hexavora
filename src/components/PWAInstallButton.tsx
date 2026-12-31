import { useState } from 'react';
import { Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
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
        onClick={() => void handleClick()}
        aria-label={isInstallable ? 'Install Hexavora app' : 'Install on phone'}
        title={isInstallable ? 'Install Hexavora app' : 'Install Hexavora on Android or iPhone'}
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#DCE6EF] bg-[#171F27] border border-[#2A3744] rounded-lg hover:bg-[#222D38] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Smartphone className="w-3.5 h-3.5 text-[#E59A38] shrink-0" aria-hidden="true" />
        <span className="hidden lg:inline">{isInstallable ? 'Install App' : 'Get App'}</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-xl bg-[#12181E] border border-[#2A3744] p-5 shadow-2xl text-[#F1F5F8]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-[#E59A38] shrink-0" aria-hidden="true" />
                <h2 id="pwa-install-title" className="font-display text-sm font-semibold">
                  Install Hexavora on your phone
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close install instructions"
                onClick={() => setShowGuide(false)}
                className="p-1 text-[#8FA2B5] hover:text-white rounded cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-3 space-y-2 text-xs text-[#C8D4E0] list-decimal list-inside leading-relaxed">
                <li>
                  Tap the <strong className="text-white">Share</strong> button in Safari.
                </li>
                <li>
                  Scroll down and tap <strong className="text-white">Add to Home Screen</strong>.
                </li>
                <li>Launch Hexavora fullscreen from your home screen.</li>
              </ol>
            ) : (
              <div className="mt-3 space-y-2.5 text-xs text-[#C8D4E0] leading-relaxed">
                <p>
                  {isAndroid
                    ? 'Open the browser menu (⋮) in Chrome and tap '
                    : 'Open this link in Chrome on your Android phone, tap the menu (⋮), and select '}
                  <strong className="text-white">Install app</strong> or{' '}
                  <strong className="text-white">Add to Home screen</strong>.
                </p>
                <p className="text-[11px] text-[#8FA2B5] bg-[#0E1318] border border-[#232E38] rounded-lg px-3 py-2">
                  It installs right away as a fullscreen early-access app with offline support. Need
                  a standalone <span className="font-mono text-[#F1F5F8]">.apk</span> file later?
                  Publish the app and wrap the live URL with{' '}
                  <strong className="text-[#F1F5F8]">PWABuilder</strong> or{' '}
                  <strong className="text-[#F1F5F8]">Bubblewrap</strong>.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-4 w-full py-2 rounded-lg bg-[#E59A38] text-[#141008] text-xs font-semibold hover:bg-[#F2AD4E] transition-colors cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-40 inline-flex items-center gap-1.5 rounded-lg bg-[#1E2430] border border-[#E59A38]/60 px-3 py-1.5 text-xs font-medium text-[#F2AD4E] shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Offline mode — cached tools ready</span>
    </div>
  );
}
