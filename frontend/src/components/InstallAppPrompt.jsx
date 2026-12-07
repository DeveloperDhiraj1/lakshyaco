import React, { useEffect, useState } from 'react';
import { Download, Share, X } from 'lucide-react';

const isIos = () => /iphone|ipad|ipod/i.test(window.navigator.userAgent);
const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

export default function InstallAppPrompt() {
  const [installEvent, setInstallEvent] = useState(null);
  const [visible, setVisible] = useState(false);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    if (isStandalone() || sessionStorage.getItem('lakshyaco-install-dismissed')) return undefined;

    const handleBeforeInstall = (event) => {
      event.preventDefault();
      setInstallEvent(event);
      setVisible(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    if (isIos()) {
      setIos(true);
      window.setTimeout(() => setVisible(true), 1500);
    }

    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  const dismiss = () => {
    sessionStorage.setItem('lakshyaco-install-dismissed', 'true');
    setVisible(false);
  };

  const install = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    await installEvent.userChoice;
    setInstallEvent(null);
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed inset-x-3 bottom-4 z-50 mx-auto max-w-md rounded-2xl border border-orange-200 bg-white p-4 shadow-2xl dark:border-orange-500/20 dark:bg-slate-900">
      <button
        type="button"
        onClick={dismiss}
        aria-label="Dismiss install prompt"
        className="absolute right-3 top-3 rounded-full p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10"
      >
        <X className="h-4 w-4" />
      </button>
      <div className="flex gap-3 pr-5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-500 text-white">
          {ios ? <Share className="h-5 w-5" /> : <Download className="h-5 w-5" />}
        </div>
        <div>
          <p className="font-semibold text-slate-900 dark:text-white">Install LakshyaCo app</p>
          {ios ? (
            <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
              Tap Share, then choose <strong>Add to Home Screen</strong>.
            </p>
          ) : (
            <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
              Install the app for faster access to tests, courses and scholarships.
            </p>
          )}
        </div>
      </div>
      {!ios && (
        <button
          type="button"
          onClick={install}
          className="mt-3 w-full rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600"
        >
          Install app
        </button>
      )}
    </div>
  );
}
