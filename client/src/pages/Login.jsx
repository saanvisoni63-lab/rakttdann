import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Mail, LockKeyhole, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const reduced = useReducedMotion();
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async (event) => {
    event.preventDefault();
    setError('');
    if (!form.email || !form.password) {
      setError('Please enter both email and password.');
      return;
    }
    setBusy(true);
    try {
      const user = await login(form);
      const from = location.state?.from;
      if (from) navigate(from, { replace: true });
      else navigate(user.role === 'admin' ? '/admin' : '/dashboard', { replace: true });
    } catch (err) {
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
          <span className="eyebrow">Welcome back</span>
          <h1>Log in to BloodBridge</h1>
          <p className="sub">Access your donor profile, requests and notifications.</p>

          {error && <div className="form-alert error" role="alert" style={{ marginBottom: 18 }}>{error}</div>}

          <form onSubmit={onSubmit} noValidate>
            <div className="field">
              <label htmlFor="email">Email address</label>
              <div className="input-group">
                <span className="input-icon"><Mail size={16} /></span>
                <input id="email" type="email" autoComplete="email" className="input" placeholder="you@example.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
            </div>
            <div className="field" style={{ marginTop: 18 }}>
              <label htmlFor="password">Password</label>
              <div className="input-group">
                <span className="input-icon"><LockKeyhole size={16} /></span>
                <input id="password" type={show ? 'text' : 'password'} autoComplete="current-password" className="input" placeholder="Your password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Hide password' : 'Show password'} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 0, color: '#999', display: 'flex' }}>
                  {show ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <div style={{ textAlign: 'right', marginTop: 8 }}>
                <Link to="/forgot-password" className="link-arrow" style={{ fontSize: 12.5 }}>Forgot password?</Link>
              </div>
            </div>
            <button type="submit" className="btn btn-primary btn-lg btn-block" style={{ marginTop: 24 }} disabled={busy}>
              {busy ? 'Signing in...' : 'Log in'} <ArrowRight size={17} />
            </button>
          </form>

          <p className="auth-footer">
            New to BloodBridge? <Link to="/register">Create an account</Link>
          </p>
          <p className="auth-footer" style={{ marginTop: 8 }}>
            Want to donate? <Link to="/register-donor">Become a donor</Link>
          </p>
        </motion.div>
      </div>
      <div className="auth-side">
        <img src="/images/donor-care.jpg" alt="" aria-hidden="true" />
        <div className="auth-side-content">
          <span className="eyebrow light">Every drop counts</span>
          <h2>Your account is the bridge between a need and a donor.</h2>
          <p>Manage your availability, respond to requests and track every connection from one place.</p>
        </div>
      </div>
    </div>
  );
}
