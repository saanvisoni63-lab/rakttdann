import { motion, useReducedMotion } from 'framer-motion';

/** Fade + slide-up on scroll. Automatically disabled for reduced-motion users. */
export default function Reveal({ children, delay = 0, y = 24, className = '', as = 'div', style, ...props }) {
  const reduced = useReducedMotion();
  const Component = motion[as] || motion.div;
  return (
    <Component
      {...props}
      className={className}
      style={style}
      initial={reduced ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.55, delay, ease: [0.2, 0.8, 0.2, 1] }}
    >
      {children}
    </Component>
  );
}
