import { statusTone, emergencyTone } from '../utils/format';

export function StatusBadge({ status }) {
  return (
    <span className={`pill pill-${statusTone(status)}`}>
      <span className="dot" /> {status}
    </span>
  );
}

export function EmergencyBadge({ level }) {
  return <span className={`pill pill-${emergencyTone(level)}`}>{level}</span>;
}

export function VerificationBadge({ status }) {
  const tone = status === 'verified' ? 'green' : status === 'rejected' ? 'grey' : 'amber';
  return <span className={`pill pill-${tone}`}>{status}</span>;
}
