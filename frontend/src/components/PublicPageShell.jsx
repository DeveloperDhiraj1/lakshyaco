import { useSelector } from 'react-redux';

import AnimatedBackground from './ui/AnimatedBackground';
import SiteHeader from './SiteHeader';
import LakshyaCoFooter from './LakshyaCoFooter';
import { cn } from '../lib/utils';

/**
 * Shared shell for public marketing pages — theme-aware background + header + optional footer.
 */
export default function PublicPageShell({
  children,
  showFooter = true,
  showHeader = true,
  className,
  contentClassName,
}) {
  const { darkMode } = useSelector((s) => s.ui);

  return (
    <div
      className={cn(
        'relative min-h-screen',
        'bg-background text-foreground',
        className
      )}
    >
      {darkMode ? (
        <AnimatedBackground />
      ) : (
        <div className="pointer-events-none absolute inset-0 bg-mesh-light opacity-80" aria-hidden="true" />
      )}

      {showHeader && <SiteHeader />}
      <div className={cn('relative z-10', contentClassName)}>{children}</div>
      {showFooter && <LakshyaCoFooter />}
    </div>
  );
}
