import React from 'react';
import { motion } from 'framer-motion';
import { Button } from './button';

export default function GradientButton({ children, as: Component = 'button', variant = 'primary', className = '', ...rest }) {
  const shadcnVariant = variant === 'ghost' ? 'secondary' : 'default';
  const asChild = Component !== 'button';
  return (
    <motion.div
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 380, damping: 24 }}
      className="inline-block"
    >
      <Button
        asChild={asChild}
        variant={shadcnVariant}
        className={className}
        {...(!asChild ? rest : {})}
      >
        {asChild ? (
          <Component {...rest}>
            {children}
          </Component>
        ) : (
          <span className="inline-flex items-center gap-2">{children}</span>
        )}
      </Button>
    </motion.div>
  );
}
