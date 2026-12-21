import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ pagination, onChange }) {
  const { page = 1, pages = 1 } = pagination || {};
  if (pages <= 1) return null;

  const numbers = [];
  const start = Math.max(1, page - 2);
  const end = Math.min(pages, start + 4);
  for (let i = start; i <= end; i += 1) numbers.push(i);

  return (
    <nav className="pagination" aria-label="Pagination">
      <button onClick={() => onChange(page - 1)} disabled={page <= 1} aria-label="Previous page">
        <ChevronLeft size={16} />
      </button>
      {start > 1 && <span className="text-muted" style={{ padding: '0 4px' }}>… </span>}
      {numbers.map((number) => (
        <button
          key={number}
          className={number === page ? 'active' : ''}
          onClick={() => onChange(number)}
          aria-current={number === page ? 'page' : undefined}
        >
          {number}
        </button>
      ))}
      {end < pages && <span className="text-muted" style={{ padding: '0 4px' }}>… </span>}
      <button onClick={() => onChange(page + 1)} disabled={page >= pages} aria-label="Next page">
        <ChevronRight size={16} />
      </button>
    </nav>
  );
}
