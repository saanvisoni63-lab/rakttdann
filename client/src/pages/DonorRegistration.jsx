import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight, HeartPulse, ShieldCheck, Info, CheckCircle2, LockKeyhole, Mail, Phone,
  UserRound, CalendarDays, MapPin, Eye, EyeOff,
} from 'lucide-react';
import toast from 'react-hot-toast';
import PageHeader from '../components/PageHeader';
import PasswordStrength from '../components/PasswordStrength';
import { authApi, donorApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { BLOOD_GROUPS, INDIAN_STATES } from '../utils/format';

const initialForm = {
  name: '', email: '', phone: '', password: '', confirmPassword: '',
  dateOfBirth: '', gender: 'prefer-not-to-say', bloodGroup: '',
  state: '', city: '', pincode: '', address: '', lastDonationDate: '',
  isAvailable: true, contactConsent: false, consent: false,
};

const groupNames = {
  'A+': 'A positive', 'A-': 'A negative', 'B+': 'B positive', 'B-': 'B negative',
  'AB+': 'AB positive', 'AB-': 'AB negative', 'O+': 'O positive', 'O-': 'O negative',
};

export default function DonorRegistration() {
  const reduced = useReducedMotion();
  const navigate = useNavigate();
  const { isAuthenticated, setUser, setDonor } = useAuth();
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  const set = (key) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
    setForm((previous) => ({ ...previous, [key]: value }));
    setErrors((previous) => ({ ...previous, [key]: undefined }));
  };

  const validate = () => {
    const next = {};
    if (!isAuthenticated) {
      if (form.name.trim().length < 2) next.name = 'Enter your full name.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = 'Enter a valid email address.';
      if (!/^[0-9]{10}$/.test(form.phone)) next.phone = 'Enter a valid 10-digit phone number.';
      if (form.password.length < 8) next.password = 'Use at least 8 characters.';
      else if (!/[A-Z]/.test(form.password) || !/[a-z]/.test(form.password) || !/[0-9]/.test(form.password)) {
        next.password = 'Include an uppercase letter, a lowercase letter and a number.';
      }
      if (form.password !== form.confirmPassword) next.confirmPassword = 'Passwords do not match.';
    }
    if (!form.bloodGroup) next.bloodGroup = 'Select your blood group.';
    if (!form.dateOfBirth) next.dateOfBirth = 'Enter your date of birth.';
    else {
      const age = (Date.now() - new Date(form.dateOfBirth).getTime()) / (365.25 * 86400000);
      if (age < 18 || age > 70) next.dateOfBirth = 'Voluntary donors must be between 18 and 70 years old.';
    }
    if (!form.state) next.state = 'Select your state.';
    if (!form.city.trim()) next.city = 'Enter your city.';
    if (!/^[1-9][0-9]{5}$/.test(form.pincode)) next.pincode = 'Enter a valid 6-digit PIN code.';
    if (form.lastDonationDate && new Date(form.lastDonationDate) > new Date()) {
      next.lastDonationDate = 'Last donation date cannot be in the future.';
    }
    if (!form.consent) next.consent = 'You must accept the declaration to continue.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    setServerError('');
    if (!validate()) {
      toast.error('Please check the highlighted fields.');
      return;
    }
    setSubmitting(true);
    try {
      const payload = { ...form };
      delete payload.confirmPassword;
      if (isAuthenticated) {
        const { data } = await donorApi.create(payload);
        setDonor(data.donor);
      } else {
        const { data } = await authApi.register({ ...payload, role: 'donor' });
        setUser(data.user);
        setDonor(data.donor);
      }
      toast.success('Welcome to the BloodBridge donor network!');
      navigate('/dashboard?tab=profile');
    } catch (error) {
      const details = error.response?.data?.details;
      if (details?.length) {
        setErrors(Object.fromEntries(details.map((item) => [item.field, item.message])));
      }
      setServerError(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Become a donor"
        subtitle="Create your donor profile in a few minutes. Your address and contact details stay private."
        crumbs={[{ label: 'Become a Donor' }]}
      />
      <section className="section-sm">
        <div className="container">
          <div className="form-layout">
            <motion.form
              className="card form-card donor-form-card"
              onSubmit={onSubmit}
              noValidate
              initial={reduced ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduced ? 0 : 0.5, ease: [0.2, 0.8, 0.2, 1] }}
            >
              <h2>Donor registration</h2>
              <p className="text-muted" style={{ fontSize: 13.5, marginTop: 6 }}>
                Fields marked <span className="text-red">*</span> are required.
              </p>

              {serverError && <div className="form-alert error" style={{ marginTop: 18 }}>{serverError}</div>}

              {!isAuthenticated && (
                <>
                  <div className="form-section-label">Account details</div>
                  <div className="form-grid">
                    <div className="field">
                      <label htmlFor="name">Full name <span className="req">*</span></label>
                      <div className="input-group">
                        <span className="input-icon"><UserRound size={16} /></span>
                        <input id="name" className="input" placeholder="As on your ID proof" value={form.name} onChange={set('name')} aria-invalid={Boolean(errors.name)} />
                      </div>
                      {errors.name && <span className="field-error">{errors.name}</span>}
                    </div>
                    <div className="field">
                      <label htmlFor="email">Email <span className="req">*</span></label>
                      <div className="input-group">
                        <span className="input-icon"><Mail size={16} /></span>
                        <input id="email" type="email" className="input" placeholder="you@example.com" value={form.email} onChange={set('email')} aria-invalid={Boolean(errors.email)} />
                      </div>
                      {errors.email && <span className="field-error">{errors.email}</span>}
                    </div>
                    <div className="field">
                      <label htmlFor="phone">Phone number <span className="req">*</span></label>
                      <div className="input-group">
                        <span className="input-icon"><Phone size={16} /></span>
                        <input id="phone" className="input" inputMode="numeric" maxLength={10} placeholder="10-digit mobile number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })} aria-invalid={Boolean(errors.phone)} />
                      </div>
                      {errors.phone && <span className="field-error">{errors.phone}</span>}
                    </div>
                    <div className="field">
                      <label htmlFor="password">Password <span className="req">*</span></label>
                      <div className="input-group">
                        <span className="input-icon"><LockKeyhole size={16} /></span>
                        <input id="password" type={showPassword ? 'text' : 'password'} className="input" placeholder="At least 8 characters" value={form.password} onChange={set('password')} aria-invalid={Boolean(errors.password)} />
                        <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 0, color: '#999', display: 'flex' }}>
                          {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                      <PasswordStrength value={form.password} />
                      {errors.password && <span className="field-error">{errors.password}</span>}
                    </div>
                    <div className="field">
                      <label htmlFor="confirm">Confirm password <span className="req">*</span></label>
                      <input id="confirm" type={showPassword ? 'text' : 'password'} className="input" placeholder="Repeat your password" value={form.confirmPassword} onChange={set('confirmPassword')} aria-invalid={Boolean(errors.confirmPassword)} />
                      {errors.confirmPassword && <span className="field-error">{errors.confirmPassword}</span>}
                    </div>
                  </div>
                </>
              )}

              <div className="form-section-label">Donor details</div>
              <div className="field">
                <label>Blood group <span className="req">*</span></label>
                <div className="group-picker">
                  {BLOOD_GROUPS.map((group) => (
                    <motion.button
                      type="button"
                      key={group}
                      className={`group-option${form.bloodGroup === group ? ' selected' : ''}`}
                      whileTap={{ scale: 0.96 }}
                      onClick={() => {
                        setForm({ ...form, bloodGroup: group });
                        setErrors({ ...errors, bloodGroup: undefined });
                      }}
                    >
                      <strong>{group}</strong>
                      <span>{groupNames[group]}</span>
                    </motion.button>
                  ))}
                </div>
                {errors.bloodGroup && <span className="field-error">{errors.bloodGroup}</span>}
              </div>

              <div className="form-grid" style={{ marginTop: 20 }}>
                <div className="field">
                  <label htmlFor="dob">Date of birth <span className="req">*</span></label>
                  <div className="input-group">
                    <span className="input-icon"><CalendarDays size={16} /></span>
                    <input id="dob" type="date" className="input" value={form.dateOfBirth} onChange={set('dateOfBirth')} aria-invalid={Boolean(errors.dateOfBirth)} />
                  </div>
                  {errors.dateOfBirth && <span className="field-error">{errors.dateOfBirth}</span>}
                </div>
                <div className="field">
                  <label htmlFor="gender">Gender (optional)</label>
                  <select id="gender" className="select" value={form.gender} onChange={set('gender')}>
                    <option value="prefer-not-to-say">Prefer not to say</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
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
                    <input id="city" className="input" placeholder="e.g. New Delhi" value={form.city} onChange={set('city')} aria-invalid={Boolean(errors.city)} />
                  </div>
                  {errors.city && <span className="field-error">{errors.city}</span>}
                </div>
                <div className="field">
                  <label htmlFor="pincode">PIN code <span className="req">*</span></label>
                  <input id="pincode" className="input" inputMode="numeric" maxLength={6} placeholder="110001" value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })} aria-invalid={Boolean(errors.pincode)} />
                  {errors.pincode && <span className="field-error">{errors.pincode}</span>}
                </div>
                <div className="field">
                  <label htmlFor="lastDonation">Last donation date (optional)</label>
                  <input id="lastDonation" type="date" className="input" value={form.lastDonationDate} onChange={set('lastDonationDate')} aria-invalid={Boolean(errors.lastDonationDate)} />
                  {errors.lastDonationDate && <span className="field-error">{errors.lastDonationDate}</span>}
                </div>
                <div className="field span-2">
                  <label htmlFor="address">Address (private — never displayed publicly)</label>
                  <textarea id="address" className="textarea" placeholder="Street, area, landmark" value={form.address} onChange={set('address')} />
                  <span className="field-hint">Stored for administrative verification only. It is never shown in search results.</span>
                </div>
              </div>

              <div className="form-section-label">Sharing preferences</div>
              <label className="checkbox-row" style={{ marginBottom: 12 }}>
                <input type="checkbox" checked={form.isAvailable} onChange={set('isAvailable')} />
                <span>I am currently available to donate blood.</span>
              </label>
              <label className="checkbox-row" style={{ marginBottom: 12 }}>
                <input type="checkbox" checked={form.contactConsent} onChange={set('contactConsent')} />
                <span>
                  I explicitly allow signed-in members to view my phone number and email when they
                  request it. I can revoke this any time from my dashboard.
                </span>
              </label>
              <label className="checkbox-row">
                <input type="checkbox" checked={form.consent} onChange={set('consent')} />
                <span>
                  I confirm the information above is accurate and I consent to being contacted by
                  BloodBridge for donation coordination. <span className="text-red">*</span>
                </span>
              </label>
              {errors.consent && <span className="field-error" style={{ marginTop: 6 }}>{errors.consent}</span>}

              <div className="notice-box" style={{ marginTop: 20 }}>
                <Info size={17} />
                <span>
                  Registration does not certify medical eligibility. Donors are screened by a
                  licensed blood bank before every donation. Please do not register if you are
                  unwell, on medication that restricts donation, or recently travelled to a
                  high-risk region.
                </span>
              </div>

              <button type="submit" className="btn btn-primary btn-lg btn-block" style={{ marginTop: 24 }} disabled={submitting}>
                {submitting ? 'Creating your profile...' : 'Register as a donor'} <ArrowRight size={17} />
              </button>
              {!isAuthenticated && (
                <p className="text-center text-muted" style={{ fontSize: 13, marginTop: 16 }}>
                  Already have an account? <Link to="/login" className="text-red" style={{ fontWeight: 700 }}>Log in</Link>
                </p>
              )}
            </motion.form>

            <aside className="form-aside donor-aside">
              <div className="donor-visual-card">
                <img src="/images/volunteer.jpg" alt="Voluntary blood donor at a community drive" />
                <div className="donor-visual-shade" />
                <div className="donor-visual-content">
                  <span className="eyebrow light">Voluntary giving</span>
                  <h3>Become the reason someone gets another tomorrow.</h3>
                  <p>Your profile helps local requesters find a willing donor — without exposing your private details.</p>
                </div>
              </div>
              <div className="card aside-card">
                <div className="feature-icon"><HeartPulse size={22} /></div>
                <h4>Why register?</h4>
                <div className="aside-point"><CheckCircle2 size={16} /><span>Be discoverable by patients matching your blood group.</span></div>
                <div className="aside-point"><CheckCircle2 size={16} /><span>Receive notifications for nearby urgent requests.</span></div>
                <div className="aside-point"><CheckCircle2 size={16} /><span>Control exactly when your contact details are shared.</span></div>
              </div>
              <div className="card aside-card">
                <div className="feature-icon"><ShieldCheck size={22} /></div>
                <h4>Your privacy</h4>
                <p>
                  Phone, email and street address are stored privately. Search results only include
                  your name, blood group and general location.
                </p>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
