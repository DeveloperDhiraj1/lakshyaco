import React from 'react';
import { motion } from 'framer-motion';

export default function GlassCard({ children, className = '', hover = true, ...rest }) {
  // bg-card gives a proper white in light mode and dark navy in dark mode
  const base = 'relative rounded-2xl border border-border bg-card p-6 shadow-sm';
  const bg = undefined;
  if (!hover) {
    return (
      <div className={`${base} ${className}`} style={bg} {...rest}>
        {children}
      </div>
    );
  }
  return (
    <motion.div
      whileHover={{ y: -2, boxShadow: '0 18px 36px -22px hsl(var(--foreground) / 0.35)' }}
      transition={{ type: 'spring', stiffness: 280, damping: 22 }}
      className={`${base} ${className}`}
      style={bg}
      {...rest}
    >
      {children}
    </motion.div>
  );
}
