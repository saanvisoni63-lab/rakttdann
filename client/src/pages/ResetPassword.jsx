import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import PasswordStrength from '../components/PasswordStrength';
import { authApi } from '../services/api';

export default function ResetPassword() {
  const reduced = useReducedMotion();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [form, setForm] = useState({ token: params.get('token') || '', password: '', confirmPassword: '' });
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async (event) => {
    event.preventDefault();
    setError('');
    if (!form.token) return setError('The reset token is missing. Please use the link from your email.');
    if (form.password.length < 8 || !/[A-Z]/.test(form.password) || !/[a-z]/.test(form.password) || !/[0-9]/.test(form.password)) {
      return setError('Use 8+ characters with upper and lower case letters and a number.');
    }
    if (form.password !== form.confirmPassword) return setError('Passwords do not match.');
    setBusy(true);
    try {
      const { data } = await authApi.resetPassword({ token: form.token, password: form.password });
      toast.success(data.message);
      navigate('/login', { replace: true });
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
          <span className="eyebrow">Set a new password</span>
          <h1>Reset password</h1>
          <p className="sub">Choose a strong password you haven't used before on BloodBridge.</p>

          {error && <div className="form-alert error" style={{ marginBottom: 18 }}>{error}</div>}
          <form onSubmit={onSubmit} noValidate>
            <div className="field">
              <label htmlFor="token">Reset token</label>
              <input id="token" className="input" value={form.token} onChange={(e) => setForm({ ...form, token: e.target.value })} placeholder="Paste the token from your email link" />
            </div>
            <div className="field" style={{ marginTop: 16 }}>
              <label htmlFor="password">New password</label>
              <div className="input-group">
                <input id="password" type={show ? 'text' : 'password'} className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                <button type="button" onClick={() => setShow((v) => !v)} aria-label="Toggle password visibility" className="password-toggle">
                  {show ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <PasswordStrength value={form.password} />
            </div>
            <div className="field" style={{ marginTop: 16 }}>
              <label htmlFor="confirm">Confirm new password</label>
              <input id="confirm" type={show ? 'text' : 'password'} className="input" value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary btn-lg btn-block" style={{ marginTop: 24 }} disabled={busy}>
              {busy ? 'Resetting...' : 'Reset password'} <ArrowRight size={17} />
            </button>
          </form>
          <p className="auth-footer"><Link to="/login">Back to login</Link></p>
        </motion.div>
      </div>
      <div className="auth-side">
        <img src="/images/volunteer.jpg" alt="" aria-hidden="true" />
        <div className="auth-side-content">
          <span className="eyebrow light">One more step</span>
          <h2>A fresh start for your account.</h2>
          <p>Once reset, you'll be able to log in immediately with your new password.</p>
        </div>
      </div>
    </div>
  );
}
