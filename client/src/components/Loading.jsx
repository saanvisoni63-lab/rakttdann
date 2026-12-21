import { SearchX } from 'lucide-react';

export function Spinner({ small = false }) {
  return <span className="spinner" style={small ? { width: 22, height: 22, borderWidth: 2.5 } : undefined} />;
}

export default function Loading({ text = 'Loading...' }) {
  return (
    <div className="loading-state" role="status" aria-live="polite">
      <Spinner />
      <span>{text}</span>
    </div>
  );
}

export function DonorCardSkeleton() {
  return (
    <div className="skeleton-card" aria-hidden="true">
      <div className="flex gap-12">
        <div className="skeleton" style={{ width: 52, height: 52, borderRadius: 14 }} />
        <div style={{ flex: 1 }}>
          <div className="skeleton" style={{ width: '45%', height: 16, marginBottom: 9 }} />
          <div className="skeleton" style={{ width: '60%', height: 11 }} />
        </div>
      </div>
      <div className="skeleton" style={{ height: 1, margin: '20px 0' }} />
      <div className="skeleton" style={{ width: '70%', height: 12, marginBottom: 12 }} />
      <div className="skeleton" style={{ width: '50%', height: 12 }} />
      <div className="skeleton" style={{ height: 40, marginTop: 24, borderRadius: 9 }} />
    </div>
  );
}

export function EmptyState({ title, description, action, icon: Icon = SearchX }) {
  return (
    <div className="empty-state">
      <div
        className="flex-center"
        style={{ width: 62, height: 62, margin: '0 auto', borderRadius: 16, background: 'var(--red-050)', color: 'var(--red)' }}
      >
        <Icon size={26} />
      </div>
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {action}
    </div>
  );
}
