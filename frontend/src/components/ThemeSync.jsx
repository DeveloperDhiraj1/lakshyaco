import { useEffect } from 'react';

/** The product uses a consistent light theme. Remove any old saved dark class. */
export default function ThemeSync() {
  useEffect(() => { document.documentElement.classList.remove('dark'); }, []);

  return null;
}
