import { useEffect, useRef, useState } from 'react';

/**
 * Hides the header when scrolling down, shows when scrolling up or near top.
 */
export function useScrollHeader(threshold = 64) {
  const [visible, setVisible] = useState(true);
  const [scrolled, setScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const lastY = useRef(0);
  const ticking = useRef(false);

  useEffect(() => {
    lastY.current = window.scrollY;

    const update = () => {
      const y = window.scrollY;
      setScrolled(y > 12);

      if (y <= threshold) {
        setVisible(true);
      } else if (y > lastY.current + 8) {
        setVisible(false);
      } else if (y < lastY.current - 8) {
        setVisible(true);
      }

      const winHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      const progress = winHeight > 0 ? (y / winHeight) * 100 : 0;
      setScrollProgress(progress);

      lastY.current = y;
      ticking.current = false;
    };

    const onScroll = () => {
      if (!ticking.current) {
        ticking.current = true;
        requestAnimationFrame(update);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [threshold]);

  return { visible, scrolled, scrollProgress };
}
