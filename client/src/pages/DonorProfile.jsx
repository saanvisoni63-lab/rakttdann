import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Link, useParams } from 'react-router-dom';
import {
  MapPin, CalendarHeart, ShieldCheck, Droplets, Phone, Send, ArrowLeft, Info, Clock3,
} from 'lucide-react';
import toast from 'react-hot-toast';
import PageHeader from '../components/PageHeader';
import Loading, { EmptyState } from '../components/Loading';
import { VerificationBadge } from '../components/StatusBadge';
import Modal from '../components/Modal';
import { donorApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { initials, formatDate } from '../utils/format';

export default function DonorProfile() {
  const reduced = useReducedMotion();
  const { id } = useParams();
  const { isAuthenticated } = useAuth();
  const [donor, setDonor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [contact, setContact] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    donorApi.get(id)
      .then(({ data }) => active && setDonor(data.donor))
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [id]);

  const requireAuth = () => {
    if (!isAuthenticated) {
      toast.error('Please log in to contact a donor.');
      return false;
    }
    return true;
  };

  const viewContact = async () => {
    if (!requireAuth()) return;
    setBusy(true);
    try {
      const { data } = await donorApi.contact(id);
      setContact(data.contact);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const requestContact = async () => {
    if (!requireAuth()) return;
    setBusy(true);
    try {
      const { data } = await donorApi.requestContact(id);
      toast.success(data.message);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Donor profile"
        subtitle="A shared profile summary. Private address and contact details remain protected."
        crumbs={[{ label: 'Find Donors', to: '/find-donors' }, { label: 'Donor Profile' }]}
      />
      <section className="section-sm">
        <div className="container-narrow">
          <Link to="/find-donors" className="link-arrow" style={{ marginBottom: 20 }}>
            <ArrowLeft size={15} /> Back to search
          </Link>

          {loading && <Loading text="Loading donor profile..." />}

          {!loading && error && (
            <EmptyState title="Profile unavailable" description={error} />
          )}

          {!loading && donor && (
            <>
              <motion.div
                className="card detail-card glass-panel"
                style={{ marginBottom: 18 }}
                initial={reduced ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reduced ? 0 : 0.45, ease: [0.2, 0.8, 0.2, 1] }}
              >
                <div className="profile-hero">
                  <div className={`donor-avatar${donor.isAvailable ? '' : ' unavailable'}`}>
                    {initials(donor.name)}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div className="flex gap-12" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
                      <h1>{donor.name}</h1>
                      <VerificationBadge status={donor.verificationStatus} />
                    </div>
                    <div className="donor-location" style={{ marginTop: 6 }}>
                      <MapPin size={14} /> {donor.city}, {donor.state} — {donor.pincode}
                    </div>
                  </div>
                  <div className="donor-group-badge" style={{ position: 'static', fontSize: 24 }}>
                    {donor.bloodGroup}
                  </div>
                </div>
                <div className="flex gap-8" style={{ flexWrap: 'wrap' }}>
                  <span className={`pill ${donor.isAvailable ? 'pill-green' : 'pill-grey'}`}>
                    <span className="dot" /> {donor.isAvailable ? 'Available to donate' : 'Currently unavailable'}
                  </span>
                  <span className="pill pill-grey"><Clock3 size={12} /> Member since {formatDate(donor.joinedAt)}</span>
                </div>
              </motion.div>

              <div className="detail-grid">
                <div className="card detail-card">
                  <h3>Profile details</h3>
                  <div className="info-list">
                    <div className="info-item">
                      <span>Blood group</span><strong>{donor.bloodGroup}</strong>
                    </div>
                    <div className="info-item">
                      <span>Successful donations</span><strong>{donor.totalDonations || 0}</strong>
                    </div>
                    <div className="info-item">
                      <span>Last donation</span><strong>{formatDate(donor.lastDonationDate)}</strong>
                    </div>
                    <div className="info-item">
                      <span>Verification</span><strong style={{ textTransform: 'capitalize' }}>{donor.verificationStatus}</strong>
                    </div>
                  </div>
                  <div className="notice-box" style={{ marginTop: 24 }}>
                    <Info size={17} />
                    <span>
                      BloodBridge does not certify medical eligibility. Every donor must undergo
                      screening at a licensed blood bank before donation.
                    </span>
                  </div>
                </div>

                <div className="card detail-card">
                  <h3>Connect with this donor</h3>
                  <p className="text-muted" style={{ fontSize: 13, marginBottom: 18 }}>
                    Private contact details are only shared when the donor has given explicit consent
                    and you are signed in.
                  </p>
                  <div style={{ display: 'grid', gap: 10 }}>
                    {donor.contactAvailable ? (
                      <button className="btn btn-primary btn-block" onClick={viewContact} disabled={busy}>
                        <Phone size={16} /> {busy ? 'Opening...' : 'View contact details'}
                      </button>
                    ) : (
                      <button className="btn btn-primary btn-block" onClick={requestContact} disabled={busy}>
                        <Send size={16} /> {busy ? 'Sending...' : 'Send connection request'}
                      </button>
                    )}
                    <Link to="/request-blood" className="btn btn-outline btn-block">
                      <Droplets size={16} /> Request blood
                    </Link>
                  </div>
                  <div className="aside-point" style={{ marginTop: 20 }}>
                    <ShieldCheck size={16} />
                    <span>The donor is notified whenever their contact details are accessed.</span>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </section>

      <Modal open={Boolean(contact)} onClose={() => setContact(null)} title="Donor contact details">
        {contact && (
          <div className="info-list">
            <div className="info-item"><span>Name</span><strong>{contact.name}</strong></div>
            <div className="info-item"><span>Phone</span><strong>{contact.phone}</strong></div>
            <div className="info-item span-2"><span>Email</span><strong>{contact.email}</strong></div>
          </div>
        )}
      </Modal>
    </>
  );
}
