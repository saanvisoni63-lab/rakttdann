import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import { authApi } from '../services/api';

export default function ForgotPassword() {
  const reduced = useReducedMotion();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [devLink, setDevLink] = useState('');
  const [error, setError] = useState('');

  const onSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const { data } = await authApi.forgotPassword(email);
      setSent(true);
      if (data.devResetLink) setDevLink(data.devResetLink);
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
          <span className="eyebrow">Account recovery</span>
          <h1>Forgot your password?</h1>
          <p className="sub">
            Enter your registered email and we'll send a secure reset link valid for 30 minutes.
          </p>

          {sent ? (
            <div className="card success-panel" style={{ padding: 30 }}>
              <div className="success-icon"><CheckCircle2 size={34} /></div>
              <h3 style={{ fontSize: 20 }}>Check your inbox</h3>
              <p className="text-muted" style={{ fontSize: 13.5, marginTop: 8 }}>
                If that email is registered, a password reset link is on its way.
              </p>
              {devLink && (
                <div className="notice-box" style={{ marginTop: 20, textAlign: 'left' }}>
                  <span>
                    <strong>Development preview:</strong> SMTP is not configured, so the token was
                    printed in the server console. <Link to={devLink}>Open reset link</Link>
                  </span>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={onSubmit} noValidate>
              {error && <div className="form-alert error" style={{ marginBottom: 16 }}>{error}</div>}
              <div className="field">
                <label htmlFor="email">Registered email address</label>
                <div className="input-group">
                  <span className="input-icon"><Mail size={16} /></span>
                  <input id="email" type="email" className="input" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
              </div>
              <button type="submit" className="btn btn-primary btn-lg btn-block" style={{ marginTop: 22 }} disabled={busy}>
                {busy ? 'Sending link...' : 'Send reset link'} <ArrowRight size={17} />
              </button>
            </form>
          )}

          <p className="auth-footer">
            <Link to="/login"><ArrowLeft size={13} style={{ verticalAlign: '-2px' }} /> Back to login</Link>
          </p>
        </motion.div>
      </div>
      <div className="auth-side">
        <img src="/images/doctor.jpg" alt="" aria-hidden="true" />
        <div className="auth-side-content">
          <span className="eyebrow light">Secure recovery</span>
          <h2>Your account stays yours.</h2>
          <p>Reset tokens expire quickly and can only be used once.</p>
        </div>
      </div>
    </div>
  );
}
