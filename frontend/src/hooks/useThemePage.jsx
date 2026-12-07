import { useSelector } from 'react-redux';

import AnimatedBackground from '../components/ui/AnimatedBackground';

/** Shared theme-aware page background for public pages. */
export function useThemePage() {
  const { darkMode } = useSelector((s) => s.ui);

  return {
    darkMode,
    pageClass: darkMode
      ? 'relative min-h-screen text-slate-100'
      : 'relative min-h-screen bg-[#F8FAFC] text-slate-800',
    meshClass: darkMode ? 'bg-mesh-dark opacity-40' : 'bg-mesh-light',
  };
}

export function ThemePageBackground({ darkMode }) {
  if (darkMode) return <AnimatedBackground />;
  return <div className="pointer-events-none absolute inset-0 bg-mesh-light" aria-hidden="true" />;
}
