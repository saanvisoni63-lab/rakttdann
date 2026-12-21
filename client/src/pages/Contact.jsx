import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Mail, Phone, MapPin, Send, CheckCircle2, Info, ShieldCheck, HelpCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import PageHeader from '../components/PageHeader';
import Reveal from '../components/Reveal';
import { api } from '../services/api';

export default function Contact() {
  const reduced = useReducedMotion();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const set = (key) => (event) => {
    setForm({ ...form, [key]: event.target.value });
    setErrors({ ...errors, [key]: undefined });
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Enter your name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = 'Enter a valid email.';
    if (form.subject.trim().length < 3) next.subject = 'Enter a subject.';
    if (form.message.trim().length < 10) next.message = 'Please write at least 10 characters.';
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      await api.post('/contact', form);
      setSent(true);
      toast.success('Your message has been received.');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  };

  const rise = (delay = 0) => reduced
    ? {}
    : {
        initial: { opacity: 0, y: 18 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.45, delay, ease: [0.2, 0.8, 0.2, 1] },
      };

  return (
    <>
      <PageHeader
        title="Contact us"
        subtitle="Questions, feedback or partnership enquiries — send them straight to our admin team."
        crumbs={[{ label: 'Contact' }]}
      />
      <section className="section-sm">
        <div className="container">
          <div className="contact-grid">
            <motion.div className="card form-card contact-form-card" {...rise(0.05)}>
              <AnimatePresence mode="wait" initial={false}>
                {sent ? (
                  <motion.div
                    key="success"
                    className="success-panel"
                    style={{ padding: 26 }}
                    initial={reduced ? false : { opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={reduced ? { opacity: 1 } : { opacity: 0, scale: 0.98 }}
                    transition={{ duration: reduced ? 0 : 0.3, ease: 'easeOut' }}
                  >
                    <div className="success-icon"><CheckCircle2 size={34} /></div>
                    <h3 style={{ fontSize: 21 }}>Message received</h3>
                    <p className="text-muted" style={{ fontSize: 13.5, marginTop: 8 }}>
                      Your message has been delivered to our admin team. We'll reply to the email
                      address you provided.
                    </p>
                    <button
                      className="btn btn-outline btn-sm"
                      style={{ marginTop: 20 }}
                      onClick={() => { setSent(false); setForm({ name: '', email: '', subject: '', message: '' }); }}
                    >
                      Send another message
                    </button>
                  </motion.div>
                ) : (
                  <motion.form
                    key="form"
                    onSubmit={onSubmit}
                    noValidate
                    initial={reduced ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={reduced ? { opacity: 1 } : { opacity: 0 }}
                    transition={{ duration: reduced ? 0 : 0.2 }}
                  >
                    <h2>Send a message</h2>
                    <p className="text-muted" style={{ fontSize: 13.5, marginTop: 6 }}>
                      Every message goes directly to our administrators.
                    </p>
                    <div className="form-grid" style={{ marginTop: 26 }}>
                      <div className="field">
                        <label htmlFor="name">Your name *</label>
                        <input id="name" className="input" value={form.name} onChange={set('name')} aria-invalid={Boolean(errors.name)} />
                        {errors.name && <span className="field-error">{errors.name}</span>}
                      </div>
                      <div className="field">
                        <label htmlFor="email">Email address *</label>
                        <input id="email" type="email" className="input" value={form.email} onChange={set('email')} aria-invalid={Boolean(errors.email)} />
                        {errors.email && <span className="field-error">{errors.email}</span>}
                      </div>
                      <div className="field span-2">
                        <label htmlFor="subject">Subject *</label>
                        <input id="subject" className="input" placeholder="What is this about?" value={form.subject} onChange={set('subject')} aria-invalid={Boolean(errors.subject)} />
                        {errors.subject && <span className="field-error">{errors.subject}</span>}
                      </div>
                      <div className="field span-2">
                        <label htmlFor="message">Message *</label>
                        <textarea id="message" className="textarea" style={{ minHeight: 160 }} placeholder="Tell us how we can help..." value={form.message} onChange={set('message')} aria-invalid={Boolean(errors.message)} />
                        {errors.message && <span className="field-error">{errors.message}</span>}
                      </div>
                    </div>
                    <button type="submit" className="btn btn-primary btn-lg" style={{ marginTop: 22 }} disabled={busy}>
                      <Send size={16} /> {busy ? 'Sending...' : 'Send message'}
                    </button>
                  </motion.form>
                )}
              </AnimatePresence>
            </motion.div>

            <div style={{ display: 'grid', gap: 16 }}>
              <Reveal className="card contact-card" delay={0.08}>
                <div className="contact-icon"><ShieldCheck size={20} /></div>
                <h4>Delivered to admin</h4>
                <p>Your enquiry is stored securely and reviewed by our administrators.</p>
              </Reveal>
              <Reveal className="card contact-card" delay={0.14}>
                <div className="contact-icon"><Mail size={20} /></div>
                <h4>Email</h4>
                <p>We reply to the email address you provide on this form.</p>
              </Reveal>
              <Reveal className="card contact-card" delay={0.2}>
                <div className="contact-icon"><Phone size={20} /></div>
                <h4>Emergency support</h4>
                <p>For urgent needs, contact your hospital blood bank or local emergency services.</p>
              </Reveal>
              <Reveal className="card contact-card" delay={0.26}>
                <div className="contact-icon"><MapPin size={20} /></div>
                <h4>Coverage</h4>
                <p>Serving voluntary donors across India.</p>
              </Reveal>
              <Reveal delay={0.32}>
                <div className="notice-box">
                  <Info size={17} />
                  <span>For a medical emergency, contact your local hospital blood bank or emergency services immediately.</span>
                </div>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      <section className="section section-tint">
        <div className="container-narrow">
          <Reveal className="section-head center">
            <span className="eyebrow"><HelpCircle size={14} /> Support</span>
            <h2 className="section-title">Frequently asked questions</h2>
            <p className="section-subtitle">Clear answers about privacy, requests and urgent medical needs.</p>
          </Reveal>
          <div className="faq-list">
            {[
              ['How quickly will my message reach an administrator?', 'Messages are stored in the platform and create an in-app notification for every active administrator. Where email delivery is configured, administrators are also notified by email.'],
              ['Will my contact details be visible to other users?', 'No. Contact details are never exposed in donor search results. Donors decide explicitly whether signed-in members may view their phone number and email.'],
              ['Can BloodBridge supply blood directly?', 'No. BloodBridge coordinates voluntary donors and does not store or supply blood. Collection, screening and transfusion are handled by licensed blood banks.'],
              ['What should I do in a critical emergency?', 'Contact your hospital blood bank or local emergency services immediately. You can also submit a request here to notify nearby voluntary donors, but it is not a substitute for emergency care.'],
              ['How do I know whether a donor is verified?', 'Verification status is shown on donor profiles. Administrators review donor profiles before marking them verified.'],
            ].map(([question, answer], index) => (
              <Reveal className="faq-item" key={question} delay={index * 0.05}>
                <h3>{question}</h3>
                <p>{answer}</p>
              </Reveal>
            ))}
          </div>
          <Reveal delay={0.25}>
            <div className="notice-box" style={{ marginTop: 28 }}>
              <Info size={17} />
              <span>
                <strong>Emergency medical disclaimer:</strong> BloodBridge is a coordination platform,
                not a medical service. Always follow the advice of qualified clinicians and your
                hospital blood bank.
              </span>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
