import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';

export default function PageHeader({ title, subtitle, crumbs = [] }) {
  const reduced = useReducedMotion();
  const item = (delay) => reduced
    ? {}
    : {
        initial: { opacity: 0, y: 14 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.5, delay, ease: [0.2, 0.8, 0.2, 1] },
      };

  return (
    <motion.section
      className="page-header"
      initial={reduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: reduced ? 0 : 0.3 }}
    >
      <div className="container">
        <motion.div className="breadcrumb" {...item(0.02)}>
          <Link to="/">Home</Link>
          {crumbs.map((crumb) => (
            <span key={crumb.label} className="flex gap-8" style={{ alignItems: 'center' }}>
              <ChevronRight size={13} />
              {crumb.to ? <Link to={crumb.to}>{crumb.label}</Link> : <span>{crumb.label}</span>}
            </span>
          ))}
        </motion.div>
        <motion.h1 {...item(0.08)}>{title}</motion.h1>
        {subtitle && <motion.p {...item(0.14)}>{subtitle}</motion.p>}
      </div>
    </motion.section>
  );
}
