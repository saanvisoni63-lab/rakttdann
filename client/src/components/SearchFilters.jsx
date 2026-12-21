import { motion, useReducedMotion } from 'framer-motion';
import { RotateCcw, SlidersHorizontal, Search } from 'lucide-react';
import { BLOOD_GROUPS, INDIAN_STATES } from '../utils/format';

export const emptyFilters = {
  bloodGroup: '',
  state: '',
  city: '',
  pincode: '',
  availability: 'all',
};

export default function SearchFilters({ filters, onChange, onSubmit, onReset, submitting }) {
  const reduced = useReducedMotion();
  const set = (key) => (event) => onChange({ ...filters, [key]: event.target.value });

  return (
    <aside className="card filter-card">
      <h3><SlidersHorizontal size={17} className="text-red" /> Refine your search</h3>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        <div className="filter-grid">
          <div className="field">
            <span className="field-label" id="filter-blood-label">Blood group</span>
            <div className="filter-groups" role="group" aria-labelledby="filter-blood-label">
              <motion.button
                type="button"
                className={`filter-group${filters.bloodGroup === '' ? ' selected' : ''}`}
                onClick={() => onChange({ ...filters, bloodGroup: '' })}
                whileTap={reduced ? undefined : { scale: 0.95 }}
                aria-pressed={filters.bloodGroup === ''}
              >
                All
              </motion.button>
              {BLOOD_GROUPS.map((group) => (
                <motion.button
                  type="button"
                  key={group}
                  className={`filter-group${filters.bloodGroup === group ? ' selected' : ''}`}
                  onClick={() => onChange({ ...filters, bloodGroup: group })}
                  whileTap={reduced ? undefined : { scale: 0.95 }}
                  aria-pressed={filters.bloodGroup === group}
                >
                  {group}
                </motion.button>
              ))}
            </div>
          </div>

          <div className="field">
            <label htmlFor="filter-state">State</label>
            <select id="filter-state" className="select" value={filters.state} onChange={set('state')}>
              <option value="">All states</option>
              {INDIAN_STATES.map((state) => <option key={state} value={state}>{state}</option>)}
            </select>
          </div>

          <div className="field">
            <label htmlFor="filter-city">City</label>
            <input
              id="filter-city"
              className="input"
              placeholder="e.g. New Delhi"
              value={filters.city}
              onChange={set('city')}
            />
          </div>

          <div className="field">
            <label htmlFor="filter-pin">PIN code</label>
            <input
              id="filter-pin"
              className="input"
              inputMode="numeric"
              maxLength={6}
              placeholder="6-digit PIN"
              value={filters.pincode}
              onChange={(event) => onChange({ ...filters, pincode: event.target.value.replace(/\D/g, '').slice(0, 6) })}
            />
          </div>

          <div className="field">
            <label htmlFor="filter-availability">Availability</label>
            <select id="filter-availability" className="select" value={filters.availability} onChange={set('availability')}>
              <option value="all">Any status</option>
              <option value="true">Available now</option>
              <option value="false">Currently unavailable</option>
            </select>
          </div>
        </div>

        <div className="filter-actions">
          <button type="submit" className="btn btn-primary btn-sm" disabled={submitting}>
            <Search size={15} /> {submitting ? 'Searching...' : 'Search donors'}
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onReset}>
            <RotateCcw size={15} /> Reset
          </button>
        </div>
      </form>
    </aside>
  );
}
