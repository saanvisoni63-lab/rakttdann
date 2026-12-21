import { motion, useReducedMotion } from 'framer-motion';
import { Link } from 'react-router-dom';

export default function NotFound() {
  const reduced = useReducedMotion();
  return (
    <motion.section
      className="not-found"
      initial={reduced ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduced ? 0 : 0.45, ease: [0.2, 0.8, 0.2, 1] }}
    >
      <div className="not-found-code">404</div>
      <h1>This page took a different route</h1>
      <p className="text-muted">The page you're looking for doesn't exist or has moved.</p>
      <Link to="/" className="btn btn-primary">Back to home</Link>
    </motion.section>
  );
}
