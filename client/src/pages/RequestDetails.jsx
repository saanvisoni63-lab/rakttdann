import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Link, useParams } from 'react-router-dom';
import {
  MapPin, Building2, CalendarDays, Phone, UserRound, Droplets, ArrowLeft, ShieldCheck, RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import PageHeader from '../components/PageHeader';
import Loading, { EmptyState } from '../components/Loading';
import { StatusBadge, EmergencyBadge } from '../components/StatusBadge';
import { requestApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatDate } from '../utils/format';

export default function RequestDetails() {
  const reduced = useReducedMotion();
  const { id } = useParams();
  const { user } = useAuth();
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => {
    setLoading(true);
    requestApi.get(id)
      .then(({ data }) => setRequest(data.request))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const updateStatus = async (status) => {
    setBusy(true);
    try {
      const { data } = await requestApi.updateStatus(id, { status });
      setRequest(data.request);
      toast.success(`Request marked ${status}.`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const isOwner = request && String(request.requesterId?._id || request.requesterId) === String(user?._id || user?.id);
  const isAdmin = user?.role === 'admin';

  return (
    <>
      <PageHeader
        title="Request details"
        subtitle="View the requirement and manage its status."
        crumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Request Details' }]}
      />
      <section className="section-sm">
        <div className="container-narrow">
          <Link to="/dashboard?tab=requests" className="link-arrow" style={{ marginBottom: 20 }}>
            <ArrowLeft size={15} /> Back to dashboard
          </Link>
          {loading && <Loading text="Loading request..." />}
          {!loading && error && (
            <EmptyState
              title="Unable to open request"
              description={error}
              action={<button className="btn btn-primary btn-sm" onClick={load}><RefreshCw size={14} /> Try again</button>}
            />
          )}
          {!loading && request && (
            <motion.div
              className="detail-grid"
              initial={reduced ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduced ? 0 : 0.45, ease: [0.2, 0.8, 0.2, 1] }}
            >
              <div className="card detail-card">
                <div className="flex-between" style={{ flexWrap: 'wrap' }}>
                  <div>
                    <span className="eyebrow">{request.requestId}</span>
                    <h2 style={{ fontSize: 26, marginTop: 4 }}>{request.bloodGroup} — {request.unitsRequired} unit(s)</h2>
                  </div>
                  <StatusBadge status={request.status} />
                </div>
                <div className="info-list" style={{ marginTop: 24 }}>
                  <div className="info-item"><span>Patient</span><strong><UserRound size={13} style={{ verticalAlign: '-2px' }} /> {request.patientName}</strong></div>
                  <div className="info-item"><span>Urgency</span><EmergencyBadge level={request.emergencyLevel} /></div>
                  <div className="info-item"><span>Hospital</span><strong><Building2 size={13} style={{ verticalAlign: '-2px' }} /> {request.hospitalName}</strong></div>
                  <div className="info-item"><span>Location</span><strong><MapPin size={13} style={{ verticalAlign: '-2px' }} /> {request.city}, {request.state} — {request.pincode}</strong></div>
                  <div className="info-item"><span>Required by</span><strong><CalendarDays size={13} style={{ verticalAlign: '-2px' }} /> {formatDate(request.requiredDate)}</strong></div>
                  <div className="info-item"><span>Submitted</span><strong>{formatDate(request.createdAt)}</strong></div>
                  <div className="info-item"><span>Contact person</span><strong>{request.contactPerson}</strong></div>
                  <div className="info-item"><span>Contact number</span><strong><Phone size={13} style={{ verticalAlign: '-2px' }} /> {request.contactNumber}</strong></div>
                </div>
                {request.additionalInformation && (
                  <div className="notice-box" style={{ marginTop: 22 }}>
                    <Droplets size={17} /><span>{request.additionalInformation}</span>
                  </div>
                )}
              </div>

              <div>
                {(isOwner || isAdmin) && (
                  <div className="card detail-card" style={{ marginBottom: 16 }}>
                    <h3 style={{ fontSize: 17 }}>Manage status</h3>
                    <p className="text-muted" style={{ fontSize: 12.5, margin: '8px 0 18px' }}>
                      {isAdmin
                        ? 'As an administrator you may update any status, including flagging a suspicious request.'
                        : 'You can mark your request fulfilled or cancel it.'}
                    </p>
                    <div style={{ display: 'grid', gap: 9 }}>
                      {request.status === 'pending' && (
                        <button className="btn btn-outline btn-sm" disabled={busy} onClick={() => updateStatus('cancelled')}>
                          Cancel request
                        </button>
                      )}
                      {request.status !== 'fulfilled' && request.status !== 'cancelled' && (
                        <button className="btn btn-primary btn-sm" disabled={busy} onClick={() => updateStatus('fulfilled')}>
                          Mark as fulfilled
                        </button>
                      )}
                      {isAdmin && (
                        <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => updateStatus('flagged')}>
                          Flag as fraudulent
                        </button>
                      )}
                    </div>
                  </div>
                )}
                <div className="card detail-card">
                  <h3 style={{ fontSize: 17 }}>Status history</h3>
                  <ul className="timeline" style={{ marginTop: 18 }}>
                    {(request.statusHistory || []).map((item, index) => (
                      <li key={index} className="done">
                        <span className="timeline-node" />
                        <strong>{item.status}</strong>
                        <span>{formatDate(item.at, { hour: 'numeric', minute: '2-digit' })}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="aside-point" style={{ marginTop: 8 }}>
                    <ShieldCheck size={16} />
                    <span>Status changes are recorded and shown to the requester.</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </section>
    </>
  );
}
