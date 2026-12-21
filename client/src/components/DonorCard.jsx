import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { MapPin, CalendarHeart, ShieldCheck, Phone, Send, UserRound } from 'lucide-react';
import toast from 'react-hot-toast';
import { donorApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { initials, formatDate } from '../utils/format';
import { VerificationBadge } from './StatusBadge';
import Modal from './Modal';

export default function DonorCard({ donor }) {
  const { isAuthenticated } = useAuth();
  const reduced = useReducedMotion();
  const [busy, setBusy] = useState(false);
  const [contact, setContact] = useState(null);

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
      const { data } = await donorApi.contact(donor.id);
      setContact(data.contact);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  };

  const requestContact = async () => {
    if (!requireAuth()) return;
    setBusy(true);
    try {
      const { data } = await donorApi.requestContact(donor.id);
      toast.success(data.message);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <motion.article
        className="card card-hover donor-card"
        initial={reduced ? false : { opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.4 }}
      >
        <div className="donor-head">
          <div className={`donor-avatar${donor.isAvailable ? '' : ' unavailable'}`}>
            {initials(donor.name)}
          </div>
          <div>
            <h3>
              {donor.name}
              <VerificationBadge status={donor.verificationStatus} />
            </h3>
            <div className="donor-location">
              <MapPin size={13} /> {donor.city}, {donor.state} · {donor.pincode}
            </div>
          </div>
        </div>

        <span className="donor-group-badge">{donor.bloodGroup}</span>

        <div className="donor-info">
          <span className={`pill ${donor.isAvailable ? 'pill-green' : 'pill-grey'}`}>
            <span className="dot" /> {donor.isAvailable ? 'Available' : 'Unavailable'}
          </span>
          <span><CalendarHeart size={13} /> {donor.lastDonationDate ? `Last: ${formatDate(donor.lastDonationDate)}` : 'No donation recorded'}</span>
          <span><ShieldCheck size={13} /> {donor.totalDonations || 0} donations</span>
        </div>

        <div className="donor-actions">
          <Link to={`/donors/${donor.id}`} className="btn btn-outline btn-sm">
            <UserRound size={15} /> Profile
          </Link>
          {donor.contactAvailable ? (
            <button className="btn btn-primary btn-sm" onClick={viewContact} disabled={busy}>
              <Phone size={15} /> {busy ? 'Opening...' : 'View contact'}
            </button>
          ) : (
            <button className="btn btn-primary btn-sm" onClick={requestContact} disabled={busy}>
              <Send size={15} /> {busy ? 'Sending...' : 'Request contact'}
            </button>
          )}
        </div>
      </motion.article>

      <Modal open={Boolean(contact)} onClose={() => setContact(null)} title="Donor contact details">
        {contact && (
          <>
            <p className="text-muted" style={{ fontSize: 13.5, marginBottom: 18 }}>
              Shared with your consent-based access. Please contact respectfully and never
              pressure a donor.
            </p>
            <div className="info-list">
              <div className="info-item"><span>Name</span><strong>{contact.name}</strong></div>
              <div className="info-item"><span>Phone</span><strong>{contact.phone}</strong></div>
              <div className="info-item span-2"><span>Email</span><strong>{contact.email}</strong></div>
            </div>
          </>
        )}
      </Modal>
    </>
  );
}
