import { Link } from 'react-router-dom';
import { Droplet } from 'lucide-react';

export default function Logo({ light = false, compact = false }) {
  return (
    <Link to="/" className="brand" aria-label="BloodBridge home">
      <span className="brand-mark">
        <Droplet size={21} strokeWidth={2.5} fill="currentColor" />
      </span>
      {!compact && (
        <span className="brand-name" style={light ? { color: '#fff' } : undefined}>
          Blood<span>Bridge</span>
        </span>
      )}
    </Link>
  );
}
