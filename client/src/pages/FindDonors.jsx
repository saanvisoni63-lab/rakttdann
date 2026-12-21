import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ShieldCheck, Info, RefreshCw } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import SearchFilters, { emptyFilters } from '../components/SearchFilters';
import DonorCard from '../components/DonorCard';
import Pagination from '../components/Pagination';
import { DonorCardSkeleton, EmptyState } from '../components/Loading';
import { donorApi } from '../services/api';

export default function FindDonors() {
  const [searchParams] = useSearchParams();
  const initial = {
    ...emptyFilters,
    bloodGroup: searchParams.get('bloodGroup') || '',
    city: searchParams.get('city') || '',
    state: searchParams.get('state') || '',
  };
  const [filters, setFilters] = useState(initial);
  const [applied, setApplied] = useState(initial);
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ results: [], pagination: { page: 1, pages: 1, total: 0 } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 8, ...applied };
      Object.keys(params).forEach((key) => {
        if (params[key] === '' || params[key] === undefined) delete params[key];
      });
      const { data: response } = await donorApi.search(params);
      setData(response);
    } catch (err) {
      setError(err.message || 'Unable to load donors right now. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [applied, page]);

  useEffect(() => { load(); }, [load]);

  const handleSubmit = () => {
    setPage(1);
    setApplied({ ...filters });
  };

  const handleReset = () => {
    setFilters(emptyFilters);
    setApplied(emptyFilters);
    setPage(1);
  };

  return (
    <>
      <PageHeader
        title="Find blood donors"
        subtitle="Search verified voluntary donors by blood group and location. Contact details are only shown with donor consent."
        crumbs={[{ label: 'Find Donors' }]}
      />
      <section className="section-sm">
        <div className="container">
          <div className="notice-box" style={{ marginBottom: 26 }}>
            <Info size={17} />
            <span>
              Donor phone numbers and emails are never listed publicly. You can send a connection
              request, or view contact details when a donor has explicitly opted in.
            </span>
          </div>

          <div className="search-shell">
            <SearchFilters
              filters={filters}
              onChange={setFilters}
              onSubmit={handleSubmit}
              onReset={handleReset}
              submitting={loading}
            />

            <div>
              <div className="results-bar">
                <div>
                  <h2>Available donors</h2>
                  <p>
                    {loading ? 'Searching…' : `${data.pagination.total} donor${data.pagination.total === 1 ? '' : 's'} found`}
                  </p>
                </div>
                <span className="pill pill-green"><ShieldCheck size={13} /> Privacy protected</span>
              </div>

              {error && (
                <div className="form-alert error" role="alert">
                  <span>{error}</span>
                  <button className="btn btn-outline btn-sm" onClick={load} style={{ marginLeft: 12 }}>
                    <RefreshCw size={14} /> Try again
                  </button>
                </div>
              )}

              {loading ? (
                <div className="donor-grid">
                  {Array.from({ length: 4 }, (_, index) => <DonorCardSkeleton key={index} />)}
                </div>
              ) : data.results.length ? (
                <>
                  <div className="donor-grid">
                    {data.results.map((donor) => <DonorCard key={donor.id} donor={donor} />)}
                  </div>
                  <Pagination pagination={data.pagination} onChange={setPage} />
                </>
              ) : (
                <EmptyState
                  title="No donors match these filters"
                  description="Try widening your location or removing a filter. You can also register as a donor to grow the network."
                  action={
                    <button className="btn btn-primary btn-sm" onClick={handleReset}>Clear filters</button>
                  }
                />
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
