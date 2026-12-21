import { motion, useReducedMotion } from 'framer-motion';

const names = {
  'A+': 'A positive', 'A-': 'A negative',
  'B+': 'B positive', 'B-': 'B negative',
  'AB+': 'AB positive', 'AB-': 'AB negative',
  'O+': 'O positive', 'O-': 'O negative',
};

export default function BloodGroupCard({ group, count, index = 0, onClick }) {
  const reduced = useReducedMotion();
  return (
    <motion.button
      type="button"
      className="group-card"
      onClick={() => onClick?.(group)}
      initial={reduced ? false : { opacity: 0 }}
      whileInView={{ opacity: 1, y: 0 }}
      whileHover={reduced ? undefined : { y: -2 }}
      whileTap={reduced ? undefined : { scale: 0.99 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.3, delay: index * 0.035 }}
      aria-label={`Find ${names[group]} donors`}
    >
      <div className="group-symbol">{group}</div>
      <div className="group-name">{names[group]}</div>
      <div className="group-count">
        <strong>{count ?? '—'}</strong> registered donors
      </div>
    </motion.button>
  );
}
