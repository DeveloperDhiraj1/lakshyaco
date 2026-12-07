import React from 'react';

export default function AnimatedBackground() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {/* Base background — follows theme */}
      <div className="absolute inset-0 bg-background" />
      {/* Dark-mode mesh — hidden in light mode */}
      <div className="absolute inset-0 bg-mesh-dark opacity-0 dark:opacity-90 transition-opacity duration-300" />
      {/* Light-mode mesh — hidden in dark mode */}
      <div className="absolute inset-0 bg-mesh-light opacity-80 dark:opacity-0 transition-opacity duration-300" />
      <div className="absolute inset-0 bg-grid-fade bg-grid opacity-[0.08] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />
      <div className="absolute -top-40 -left-32 h-96 w-96 rounded-full bg-primary/10 blur-[130px] dark:opacity-60" />
      <div className="absolute top-1/3 -right-40 h-96 w-96 rounded-full bg-secondary/10 blur-[140px] dark:opacity-60" />
      <div className="absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-primary/5 blur-[130px]" />
    </div>
  );
}
