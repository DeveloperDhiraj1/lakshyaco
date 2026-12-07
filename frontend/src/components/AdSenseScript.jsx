import { useEffect } from 'react';

const ADSENSE_SCRIPT_ID = 'lakshyaco-adsense-script';

export default function AdSenseScript() {
  const clientId = import.meta.env.VITE_ADSENSE_CLIENT_ID?.trim();

  useEffect(() => {
    if (!clientId || !/^ca-pub-\d+$/.test(clientId)) return undefined;
    if (document.getElementById(ADSENSE_SCRIPT_ID)) return undefined;

    const script = document.createElement('script');
    script.id = ADSENSE_SCRIPT_ID;
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${clientId}`;
    document.head.appendChild(script);

    return () => {
      script.remove();
    };
  }, [clientId]);

  return null;
}
