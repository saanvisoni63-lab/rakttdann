import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, UserRound, Droplets, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import PasswordStrength from '../components/PasswordStrength';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const reduced = useReducedMotion();
  const navigate = useNavigate();
  const { register } = useAuth();
  const [type, setType] = useState('requester');
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  const set = (key) => (event) => {
    setForm({ ...form, [key]: event.target.value });
    setFieldErrors({ ...fieldErrors, [key]: undefined });
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    setError('');
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Enter your full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = 'Enter a valid email address.';
    if (!/^[0-9]{10}$/.test(form.phone)) next.phone = 'Enter a valid 10-digit phone number.';
    if (form.password.length < 8 || !/[A-Z]/.test(form.password) || !/[a-z]/.test(form.password) || !/[0-9]/.test(form.password)) {
      next.password = 'Use 8+ characters with upper and lower case letters and a number.';
    }
    if (form.password !== form.confirmPassword) next.confirmPassword = 'Passwords do not match.';
    setFieldErrors(next);
    if (Object.keys(next).length) return;

    setBusy(true);
    try {
      await register(form);
      navigate('/dashboard');
    } catch (err) {
      const details = err.response?.data?.details;
      if (details?.length) setFieldErrors(Object.fromEntries(details.map((d) => [d.field, d.message])));
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-wrap">
      <div className="auth-panel">
        <motion.div
          className="auth-panel-inner"
          initial={reduced ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduced ? 0 : 0.5, ease: [0.2, 0.8, 0.2, 1] }}
        >
          <span className="eyebrow">Join the network</span>
          <h1>Create your account</h1>
          <p className="sub">Choose how you'd like to use BloodBridge.</p>

          <div className="tab-list">
            <button type="button" className={`tab-btn${type === 'requester' ? ' active' : ''}`} onClick={() => setType('requester')}>
              <UserRound size={14} style={{ verticalAlign: '-2px', marginRight: 5 }} /> I need blood
            </button>
            <button type="button" className={`tab-btn${type === 'donor' ? ' active' : ''}`} onClick={() => setType('donor')}>
              <Droplets size={14} style={{ verticalAlign: '-2px', marginRight: 5 }} /> I want to donate
            </button>
          </div>

          {type === 'donor' ? (
            <div className="card aside-card" style={{ padding: 26 }}>
              <div className="feature-icon"><Droplets size={22} /></div>
              <h4>Donor accounts need a profile</h4>
              <p>
                Your donor registration collects your blood group, location, eligibility
                declaration and sharing preferences in one place.
              </p>
              <div className="aside-point"><CheckCircle2 size={16} /><span>Private address, consent controls and verification status.</span></div>
              <Link to="/register-donor" className="btn btn-primary btn-block" style={{ marginTop: 20 }}>
                Continue donor registration <ArrowRight size={16} />
              </Link>
            </div>
          ) : (
            <form onSubmit={onSubmit} noValidate>
              {error && <div className="form-alert error" style={{ marginBottom: 16 }}>{error}</div>}
              <div className="field">
                <label htmlFor="name">Full name</label>
                <input id="name" className="input" placeholder="Your full name" value={form.name} onChange={set('name')} aria-invalid={Boolean(fieldErrors.name)} />
                {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
              </div>
              <div className="field" style={{ marginTop: 16 }}>
                <label htmlFor="email">Email address</label>
                <input id="email" type="email" className="input" placeholder="you@example.com" value={form.email} onChange={set('email')} aria-invalid={Boolean(fieldErrors.email)} />
                {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
              </div>
              <div className="field" style={{ marginTop: 16 }}>
                <label htmlFor="phone">Phone number</label>
                <input id="phone" className="input" inputMode="numeric" maxLength={10} placeholder="10-digit mobile number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })} aria-invalid={Boolean(fieldErrors.phone)} />
                {fieldErrors.phone && <span className="field-error">{fieldErrors.phone}</span>}
              </div>
              <div className="field" style={{ marginTop: 16 }}>
                <label htmlFor="password">Password</label>
                <div className="input-group">
                  <input id="password" type={show ? 'text' : 'password'} className="input" placeholder="Create a strong password" value={form.password} onChange={set('password')} aria-invalid={Boolean(fieldErrors.password)} />
                  <button type="button" onClick={() => setShow((v) => !v)} aria-label="Toggle password visibility" style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 0, color: '#999', display: 'flex' }}>
                    {show ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                <PasswordStrength value={form.password} />
                {fieldErrors.password && <span className="field-error">{fieldErrors.password}</span>}
              </div>
              <div className="field" style={{ marginTop: 16 }}>
                <label htmlFor="confirm">Confirm password</label>
                <input id="confirm" type={show ? 'text' : 'password'} className="input" placeholder="Repeat your password" value={form.confirmPassword} onChange={set('confirmPassword')} aria-invalid={Boolean(fieldErrors.confirmPassword)} />
                {fieldErrors.confirmPassword && <span className="field-error">{fieldErrors.confirmPassword}</span>}
              </div>
              <button type="submit" className="btn btn-primary btn-lg btn-block" style={{ marginTop: 24 }} disabled={busy}>
                {busy ? 'Creating account...' : 'Create account'} <ArrowRight size={17} />
              </button>
            </form>
          )}

          <p className="auth-footer">
            Already registered? <Link to="/login">Log in</Link>
          </p>
        </motion.div>
      </div>
      <div className="auth-side">
        <img src="/images/medical-team.jpg" alt="" aria-hidden="true" />
        <div className="auth-side-content">
          <span className="eyebrow light">A community of donors</span>
          <h2>Simple, secure and built around privacy.</h2>
          <p>Your details are protected. Contact information is shared only with your explicit consent.</p>
        </div>
      </div>
    </div>
  );
}
