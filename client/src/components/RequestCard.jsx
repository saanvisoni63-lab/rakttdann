import { Link } from 'react-router-dom';
import { MapPin, Building2, ArrowUpRight } from 'lucide-react';
import { relativeTime } from '../utils/format';
import { StatusBadge, EmergencyBadge } from './StatusBadge';

export default function RequestCard({ request }) {
  return (
    <article className="card card-hover request-card">
      <div className="request-top">
        <div className="request-group">{request.bloodGroup}</div>
        <StatusBadge status={request.status} />
      </div>
      <div className="request-title">
        {request.patientName || `${request.unitsRequired} unit(s) needed`}
      </div>
      <div className="request-meta">
        <Building2 size={13} /> {request.hospitalName}
      </div>
      <div className="request-meta">
        <MapPin size={13} /> {request.city}, {request.state}
      </div>
      <div className="request-lines">
        <div className="request-line"><span>Units required</span><strong>{request.unitsRequired}</strong></div>
        <div className="request-line"><span>Urgency</span><EmergencyBadge level={request.emergencyLevel} /></div>
        <div className="request-line"><span>Posted</span><strong>{relativeTime(request.createdAt)}</strong></div>
      </div>
      <div className="request-footer">
        <span className="text-muted" style={{ fontSize: 11.5, fontFamily: 'monospace' }}>
          {request.requestId}
        </span>
        <Link
          to={request.isOwner || request.contactNumber ? `/requests/${request.id}` : `/track/${request.requestId}`}
          className="link-arrow"
        >
          View details <ArrowUpRight size={14} />
        </Link>
      </div>
    </article>
  );
}
