import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  ArrowRight, CheckCircle2, Info, CalendarDays, MapPin, Building2, UserRound,
  Phone, Droplets, Siren, ClipboardCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import PageHeader from '../components/PageHeader';
import Reveal from '../components/Reveal';
import { requestApi } from '../services/api';
import { BLOOD_GROUPS, INDIAN_STATES, formatDate } from '../utils/format';

const initialForm = {
  patientName: '', bloodGroup: '', unitsRequired: 1, hospitalName: '', city: '', state: '',
  pincode: '', requiredDate: '', contactPerson: '', contactNumber: '',
  emergencyLevel: 'urgent', additionalInformation: '',
};

const levels = [
  { value: 'routine', label: 'Routine', hint: 'Planned requirement', tone: 'grey' },
  { value: 'urgent', label: 'Urgent', hint: 'Needed within days', tone: 'amber' },
  { value: 'critical', label: 'Critical', hint: 'Immediate requirement', tone: 'red' },
];

export default function BloodRequest() {
  const reduced = useReducedMotion();
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState(null);

  const set = (key) => (event) => {
    setForm((previous) => ({ ...previous, [key]: event.target.value }));
    setErrors((previous) => ({ ...previous, [key]: undefined }));
  };

  const validate = () => {
    const next = {};
    if (!form.patientName.trim()) next.patientName = 'Enter the patient name.';
    if (!form.bloodGroup) next.bloodGroup = 'Select the required blood group.';
    if (!Number.isInteger(Number(form.unitsRequired)) || Number(form.unitsRequired) < 1 || Number(form.unitsRequired) > 20) {
      next.unitsRequired = 'Units must be between 1 and 20.';
    }
    if (!form.hospitalName.trim()) next.hospitalName = 'Enter the hospital name.';
    if (!form.city.trim()) next.city = 'Enter the hospital city.';
    if (!form.state) next.state = 'Select the hospital state.';
    if (!/^[1-9][0-9]{5}$/.test(form.pincode)) next.pincode = 'Enter a valid 6-digit PIN code.';
    if (!form.requiredDate) next.requiredDate = 'Select the date blood is required.';
    else if (new Date(form.requiredDate).getTime() < Date.now() - 86400000) next.requiredDate = 'Required date cannot be in the past.';
    if (!form.contactPerson.trim()) next.contactPerson = 'Enter a contact person.';
    if (!/^[0-9]{10}$/.test(form.contactNumber)) next.contactNumber = 'Enter a valid 10-digit contact number.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) {
      toast.error('Please check the highlighted fields.');
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await requestApi.create(form);
      setCreated(data);
      toast.success('Blood request submitted successfully.');
    } catch (error) {
      const details = error.response?.data?.details;
      if (details?.length) setErrors(Object.fromEntries(details.map((item) => [item.field, item.message])));
      else toast.error(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (created) {
    return (
      <>
        <PageHeader title="Request submitted" crumbs={[{ label: 'Request Blood', to: '/request-blood' }, { label: 'Submitted' }]} />
        <section className="section-sm">
          <div className="container-narrow">
            <div className="card success-panel">
              <div className="success-icon"><CheckCircle2 size={38} /></div>
              <h2 style={{ fontSize: 28 }}>Your request is now live</h2>
              <p className="text-muted" style={{ maxWidth: 520, margin: '12px auto 0' }}>
                We notified available {created.request.bloodGroup} donors near {created.request.city}.
                Save the tracking ID below to follow the request status.
              </p>
              <div className="tracking-id">{created.trackingId}</div>
              <div className="flex gap-12" style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
                <Link to={`/track/${created.trackingId}`} className="btn btn-primary">
                  Track request <ArrowRight size={16} />
                </Link>
                <Link to="/dashboard?tab=requests" className="btn btn-outline">Go to dashboard</Link>
              </div>
              <div className="notice-box" style={{ maxWidth: 520, margin: '28px auto 0', textAlign: 'left' }}>
                <Info size={17} />
                <span>
                  For a critical emergency, always contact the hospital blood bank directly.
                  This platform supports donor discovery and does not replace medical services.
                </span>
              </div>
            </div>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Request blood"
        subtitle="Tell us what you need. Matching voluntary donors near your hospital will be notified immediately."
        crumbs={[{ label: 'Request Blood' }]}
      />
      <section className="section-sm">
        <div className="container">
          <div className="form-layout">
            <Reveal className="card form-card" as="form" onSubmit={onSubmit} noValidate>
              <h2>Blood requirement details</h2>
              <p className="text-muted" style={{ fontSize: 13.5, marginTop: 6 }}>
                Fields marked <span className="text-red">*</span> are required.
              </p>

              <div className="form-section-label">Patient & blood requirement</div>
              <div className="form-grid">
                <div className="field">
                  <label htmlFor="patient">Patient name <span className="req">*</span></label>
                  <div className="input-group">
                    <span className="input-icon"><UserRound size={16} /></span>
                    <input id="patient" className="input" placeholder="Full name of the patient" value={form.patientName} onChange={set('patientName')} aria-invalid={Boolean(errors.patientName)} />
                  </div>
                  {errors.patientName && <span className="field-error">{errors.patientName}</span>}
                </div>
                <div className="field span-2">
                  <span className="field-label">Required blood group <span className="req">*</span></span>
                  <div className="group-picker" role="group" aria-label="Required blood group">
                    {BLOOD_GROUPS.map((group) => (
                      <motion.button
                        type="button"
                        key={group}
                        className={`group-option${form.bloodGroup === group ? ' selected' : ''}`}
                        whileTap={reduced ? undefined : { scale: 0.96 }}
                        aria-pressed={form.bloodGroup === group}
                        onClick={() => {
                          setForm((previous) => ({ ...previous, bloodGroup: group }));
                          setErrors((previous) => ({ ...previous, bloodGroup: undefined }));
                        }}
                      >
                        <strong>{group}</strong>
                      </motion.button>
                    ))}
                  </div>
                  {errors.bloodGroup && <span className="field-error">{errors.bloodGroup}</span>}
                </div>
                <div className="field">
                  <label htmlFor="units">Units required <span className="req">*</span></label>
                  <input id="units" type="number" min="1" max="20" className="input" value={form.unitsRequired} onChange={set('unitsRequired')} aria-invalid={Boolean(errors.unitsRequired)} />
                  {errors.unitsRequired && <span className="field-error">{errors.unitsRequired}</span>}
                </div>
                <div className="field">
                  <label htmlFor="neededBy">Required date <span className="req">*</span></label>
                  <div className="input-group">
                    <span className="input-icon"><CalendarDays size={16} /></span>
                    <input id="neededBy" type="date" className="input" value={form.requiredDate} onChange={set('requiredDate')} aria-invalid={Boolean(errors.requiredDate)} />
                  </div>
                  {errors.requiredDate && <span className="field-error">{errors.requiredDate}</span>}
                </div>
              </div>

              <div className="form-section-label">Hospital location</div>
              <div className="form-grid">
                <div className="field span-2">
                  <label htmlFor="hospital">Hospital name <span className="req">*</span></label>
                  <div className="input-group">
                    <span className="input-icon"><Building2 size={16} /></span>
                    <input id="hospital" className="input" placeholder="Hospital or blood bank name" value={form.hospitalName} onChange={set('hospitalName')} aria-invalid={Boolean(errors.hospitalName)} />
                  </div>
                  {errors.hospitalName && <span className="field-error">{errors.hospitalName}</span>}
                </div>
                <div className="field">
                  <label htmlFor="state">State <span className="req">*</span></label>
                  <select id="state" className="select" value={form.state} onChange={set('state')} aria-invalid={Boolean(errors.state)}>
                    <option value="">Select state</option>
                    {INDIAN_STATES.map((state) => <option key={state} value={state}>{state}</option>)}
                  </select>
                  {errors.state && <span className="field-error">{errors.state}</span>}
                </div>
                <div className="field">
                  <label htmlFor="city">City <span className="req">*</span></label>
                  <div className="input-group">
                    <span className="input-icon"><MapPin size={16} /></span>
                    <input id="city" className="input" placeholder="Hospital city" value={form.city} onChange={set('city')} aria-invalid={Boolean(errors.city)} />
                  </div>
                  {errors.city && <span className="field-error">{errors.city}</span>}
                </div>
                <div className="field">
                  <label htmlFor="pincode">PIN code <span className="req">*</span></label>
                  <input id="pincode" className="input" inputMode="numeric" maxLength={6} placeholder="110001" value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })} aria-invalid={Boolean(errors.pincode)} />
                  {errors.pincode && <span className="field-error">{errors.pincode}</span>}
                </div>
              </div>

              <div className="form-section-label">Contact & urgency</div>
              <div className="form-grid">
                <div className="field">
                  <label htmlFor="contact">Contact person <span className="req">*</span></label>
                  <input id="contact" className="input" placeholder="Name of the coordinating person" value={form.contactPerson} onChange={set('contactPerson')} aria-invalid={Boolean(errors.contactPerson)} />
                  {errors.contactPerson && <span className="field-error">{errors.contactPerson}</span>}
                </div>
                <div className="field">
                  <label htmlFor="contactNo">Contact number <span className="req">*</span></label>
                  <div className="input-group">
                    <span className="input-icon"><Phone size={16} /></span>
                    <input id="contactNo" className="input" inputMode="numeric" maxLength={10} placeholder="10-digit mobile number" value={form.contactNumber} onChange={(e) => setForm({ ...form, contactNumber: e.target.value.replace(/\D/g, '').slice(0, 10) })} aria-invalid={Boolean(errors.contactNumber)} />
                  </div>
                  {errors.contactNumber && <span className="field-error">{errors.contactNumber}</span>}
                </div>
              </div>

              <div className="field" style={{ marginTop: 20 }}>
                <label>Emergency level</label>
                <div className="grid-3" style={{ gap: 10 }}>
                  {levels.map((level) => (
                    <button
                      type="button"
                      key={level.value}
                      className={`group-option${form.emergencyLevel === level.value ? ' selected' : ''}`}
                      onClick={() => setForm({ ...form, emergencyLevel: level.value })}
                    >
                      <strong style={{ fontSize: 14 }}>{level.label}</strong>
                      <span>{level.hint}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="field" style={{ marginTop: 20 }}>
                <label htmlFor="info">Additional information (optional)</label>
                <textarea id="info" className="textarea" maxLength={1000} placeholder="Any details that may help donors — e.g. patient condition, timing constraints" value={form.additionalInformation} onChange={set('additionalInformation')} />
                <span className="field-hint">{form.additionalInformation.length}/1000 characters. Please do not include sensitive medical records.</span>
              </div>

              <button type="submit" className="btn btn-primary btn-lg btn-block" style={{ marginTop: 24 }} disabled={submitting}>
                <Droplets size={17} /> {submitting ? 'Submitting request...' : 'Submit blood request'}
              </button>
            </Reveal>

            <aside className="form-aside">
              <div className="card aside-card">
                <div className="feature-icon"><ClipboardCheck size={22} /></div>
                <h4>What happens next?</h4>
                <div className="aside-point"><CheckCircle2 size={16} /><span>You receive a unique tracking ID instantly.</span></div>
                <div className="aside-point"><CheckCircle2 size={16} /><span>Matching donors are notified in real time.</span></div>
                <div className="aside-point"><CheckCircle2 size={16} /><span>Update the status once your need is met.</span></div>
              </div>
              <div className="card aside-card">
                <div className="feature-icon"><Siren size={22} /></div>
                <h4>In a critical emergency</h4>
                <p>
                  Contact the hospital blood bank or emergency services directly. BloodBridge is
                  a coordination tool and is not a substitute for medical care.
                </p>
                <div className="notice-box" style={{ marginTop: 12 }}><Info size={16} /><span>Expected date: {form.requiredDate ? formatDate(form.requiredDate) : 'Not selected'}</span></div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
