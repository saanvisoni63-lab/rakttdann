import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Link, useParams } from 'react-router-dom';
import { Search, MapPin, Building2, Droplets, CalendarDays, ShieldCheck } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import { StatusBadge, EmergencyBadge } from '../components/StatusBadge';
import { requestApi } from '../services/api';
import { formatDate } from '../utils/format';

export default function TrackRequest() {
  const reduced = useReducedMotion();
  const { requestId: paramId } = useParams();
  const [value, setValue] = useState(paramId || '');
  const [request, setRequest] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const track = async (id) => {
    if (!id.trim()) return setError('Enter a tracking ID to continue.');
    setError('');
    setBusy(true);
    try {
      const { data } = await requestApi.track(id.trim());
      setRequest(data.request);
    } catch (err) {
      setRequest(null);
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (paramId) track(paramId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramId]);

  return (
    <>
      <PageHeader
        title="Track a blood request"
        subtitle="Enter the tracking ID shared when the request was submitted to see its current status."
        crumbs={[{ label: 'Track Request' }]}
      />
      <section className="section-sm">
        <div className="container-narrow">
          <motion.div
            className="card glass-panel"
            style={{ padding: 28, marginBottom: request ? 20 : 0 }}
            initial={reduced ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduced ? 0 : 0.45, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <form
              className="track-form"
              onSubmit={(event) => {
                event.preventDefault();
                track(value);
              }}
            >
              <div className="field">
                <label htmlFor="tracking">Tracking ID</label>
                <input id="tracking" className="input" placeholder="e.g. BB-2026-8F3A2C" value={value} onChange={(e) => setValue(e.target.value.toUpperCase())} />
              </div>
              <button type="submit" className="btn btn-primary" disabled={busy}>
                <Search size={16} /> {busy ? 'Tracking...' : 'Track request'}
              </button>
            </form>
            {error && <div className="form-alert error" style={{ marginTop: 16 }}>{error}</div>}
            <p className="field-hint" style={{ marginTop: 12 }}>
              Tracking shows limited status information only. Patient and contact details are never
              exposed publicly.
            </p>
          </motion.div>

          {request && (
            <div className="card detail-card">
              <div className="flex-between" style={{ flexWrap: 'wrap' }}>
                <div>
                  <span className="eyebrow">Request {request.requestId}</span>
                  <h2 style={{ fontSize: 24, marginTop: 4 }}>
                    {request.bloodGroup} · {request.unitsRequired} unit{request.unitsRequired > 1 ? 's' : ''}
                  </h2>
                </div>
                <StatusBadge status={request.status} />
              </div>

              <div className="notice-box" style={{ margin: '22px 0' }}>
                <ShieldCheck size={17} />
                <span>Privacy notice: this public view intentionally hides patient names and contact details.</span>
              </div>

              <div className="info-list">
                <div className="info-item"><span>Hospital</span><strong><Building2 size={13} style={{ verticalAlign: '-2px' }} /> {request.hospitalName}</strong></div>
                <div className="info-item"><span>Location</span><strong><MapPin size={13} style={{ verticalAlign: '-2px' }} /> {request.city}, {request.state}</strong></div>
                <div className="info-item"><span>Required by</span><strong><CalendarDays size={13} style={{ verticalAlign: '-2px' }} /> {formatDate(request.requiredDate)}</strong></div>
                <div className="info-item"><span>Urgency</span><EmergencyBadge level={request.emergencyLevel} /></div>
              </div>

              <hr className="divider" style={{ margin: '28px 0 24px' }} />
              <h3 style={{ fontSize: 17, marginBottom: 22 }}>Request timeline</h3>
              <ul className="timeline">
                {(request.statusHistory || []).map((item, index) => (
                  <li key={`${item.status}-${index}`} className="done">
                    <span className="timeline-node" />
                    <strong>{item.status}</strong>
                    <span>{formatDate(item.at, { hour: 'numeric', minute: '2-digit' })}</span>
                  </li>
                ))}
              </ul>

              <div className="flex gap-12" style={{ marginTop: 26, flexWrap: 'wrap' }}>
                <Link to="/request-blood" className="btn btn-primary btn-sm"><Droplets size={15} /> Submit a request</Link>
                <Link to="/find-donors" className="btn btn-outline btn-sm">Find donors</Link>
              </div>
            </div>
          )}

          {!request && !error && (
            <div className="notice-box" style={{ marginTop: 18 }}>
              <ShieldCheck size={17} />
              <span>Enter the tracking ID you received when the request was submitted.</span>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
