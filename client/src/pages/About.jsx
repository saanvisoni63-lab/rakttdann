import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Target, Eye, HeartPulse, Workflow, ShieldCheck, UsersRound, ArrowRight, Droplets,
  HelpCircle, AlertTriangle,
} from 'lucide-react';
import PageHeader from '../components/PageHeader';
import Reveal from '../components/Reveal';
import Button from '../components/Button';
import StatCounter from '../components/StatCounter';
import { statsApi } from '../services/api';

const values = [
  { icon: ShieldCheck, title: 'Privacy by design', text: 'Personal contact details stay private unless a donor explicitly chooses to share them.' },
  { icon: UsersRound, title: 'Voluntary giving', text: 'We connect willing donors with patients — never pressure or paid donation.' },
  { icon: HeartPulse, title: 'Safety first', text: 'Every donor is screened by a licensed blood bank before donation.' },
  { icon: Workflow, title: 'Clear process', text: 'From request to fulfilment, every step is visible and tracked.' },
];

export default function About() {
  const [impact, setImpact] = useState(null);
  useEffect(() => {
    let active = true;
    statsApi.get().then(({ data }) => active && setImpact(data.stats)).catch(() => {});
    return () => { active = false; };
  }, []);

  return (
    <>
      <PageHeader
        title="About BloodBridge"
        subtitle="A platform built to make voluntary blood donation simpler, safer and more transparent."
        crumbs={[{ label: 'About Us' }]}
      />

      <section className="section">
        <div className="container">
          <div className="about-split">
            <Reveal>
              <span className="eyebrow" id="mission">Our mission</span>
              <h2 className="section-title">Make the right donor reachable at the right time.</h2>
              <p className="lead" style={{ marginTop: 20 }}>
                BloodBridge is a focused donor finder: a place where a patient's family can find
                verified voluntary donors nearby, and where donors can choose when and how they
                are contacted.
              </p>
              <p className="text-muted" style={{ marginTop: 16, fontSize: 15 }}>
                We believe good healthcare technology should be calm, clear and respectful of
                privacy. That principle shapes every feature — from search filters to consent-based
                contact sharing.
              </p>
              <div style={{ marginTop: 28 }}>
                <Button to="/find-donors" icon={ArrowRight}>Explore donors</Button>
              </div>
            </Reveal>
            <Reveal delay={0.1} className="about-img">
              <img src="/images/doctor.jpg" alt="Healthcare professional at work" />
            </Reveal>
          </div>
        </div>
      </section>

      <section className="section section-tint">
        <div className="container">
          <div className="grid-2">
            <Reveal className="card" style={{ padding: 34 }}>
              <div className="feature-icon"><Target size={22} /></div>
              <h3 style={{ fontSize: 21 }}>Our vision</h3>
              <p className="text-muted" style={{ marginTop: 12, fontSize: 14.5 }}>
                A community where no urgent blood requirement goes unanswered because the right
                donor was simply hard to find. We aim to reduce the friction between intention and
                action — for donors and requesters alike.
              </p>
            </Reveal>
            <Reveal className="card" style={{ padding: 34 }} delay={0.08}>
              <div className="feature-icon"><Eye size={22} /></div>
              <h3 style={{ fontSize: 21 }}>Our approach</h3>
              <p className="text-muted" style={{ marginTop: 12, fontSize: 14.5 }}>
                Keep the interface simple, keep the data protected, and measure success by real
                connections. We do not certify medical eligibility — that remains the
                responsibility of licensed blood banks.
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <Reveal className="section-head center">
            <span className="eyebrow" id="donation-matters">Why donation matters</span>
            <h2 className="section-title">A single donation can change several lives</h2>
            <p className="section-subtitle">
              Blood cannot be manufactured. It comes from healthy volunteers who choose to give.
            </p>
          </Reveal>
          <div className="grid-4">
            {values.map((value, index) => (
              <Reveal className="card feature-card" key={value.title} delay={index * 0.07}>
                <div className="feature-icon"><value.icon size={21} /></div>
                <h3>{value.title}</h3>
                <p>{value.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-tint">
        <div className="container">
          <Reveal className="section-head center">
            <span className="eyebrow" id="how-it-works">How BloodBridge works</span>
            <h2 className="section-title">Designed around a simple journey</h2>
          </Reveal>
          <div className="grid-3">
            {[
              ['1', 'Create a profile', 'Donors register with their blood group and general location. Private details stay hidden.'],
              ['2', 'Submit or search', 'Requesters file a tracked request; donors browse or receive matching notifications.'],
              ['3', 'Connect safely', 'Contact is exchanged only with consent, and both sides can follow the request status.'],
            ].map(([number, title, text], index) => (
              <Reveal className="card value-card" key={title} delay={index * 0.08}>
                <div className="step-num">{number}</div>
                <h3>{title}</h3>
                <p>{text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <Reveal className="section-head center">
            <span className="eyebrow" id="impact">Our impact</span>
            <h2 className="section-title">Measured by real activity</h2>
            <p className="section-subtitle">Every number below comes directly from the live BloodBridge database.</p>
          </Reveal>
          <div className="stats-grid impact-grid">
            <div className="stat-item"><div className="stat-number"><StatCounter value={impact?.registeredDonors ?? null} /></div><div className="stat-label">Registered donors</div></div>
            <div className="stat-item"><div className="stat-number"><StatCounter value={impact?.verifiedDonors ?? null} /></div><div className="stat-label">Verified profiles</div></div>
            <div className="stat-item"><div className="stat-number"><StatCounter value={impact?.bloodRequests ?? null} /></div><div className="stat-label">Blood requests</div></div>
            <div className="stat-item"><div className="stat-number"><StatCounter value={impact?.livesConnected ?? null} /></div><div className="stat-label">Lives connected</div></div>
          </div>
          <p className="text-center text-muted" style={{ fontSize: 12.5, marginTop: 16 }}>
            Counters show — while live data is unavailable. Medical screening and donation remain the responsibility of licensed blood banks.
          </p>
        </div>
      </section>

      <section className="section section-tint" id="eligibility">
        <div className="container-narrow">
          <Reveal className="section-head center">
            <span className="eyebrow"><HelpCircle size={14} /> Good to know</span>
            <h2 className="section-title">Frequently asked questions</h2>
            <p className="section-subtitle">Clear answers about giving, privacy and urgent needs.</p>
          </Reveal>
          <div className="faq-list">
            {[
              ['Who is eligible to donate?', 'Eligibility is decided by licensed blood banks through medical screening. BloodBridge only helps connect willing volunteers with requesters; we do not certify medical eligibility.'],
              ['Can other users see my phone number or email?', 'No. Search results never include private contact details. A donor must explicitly opt in before a signed-in member can view their phone number or email, and the donor is notified when it happens.'],
              ['Does BloodBridge store or supply blood?', 'No. We are a coordination platform. Blood collection, testing, storage and transfusion are handled entirely by licensed blood banks and healthcare professionals.'],
              ['What does a verified badge mean?', 'Verification is reviewed by BloodBridge administrators. It indicates the profile has been reviewed, not that a donor is medically cleared — screening still happens at the blood bank.'],
              ['What should I do in a critical emergency?', 'Contact your hospital blood bank or local emergency services immediately. A BloodBridge request can notify voluntary donors, but it is not a substitute for emergency medical care.'],
            ].map(([question, answer], index) => (
              <Reveal className="faq-item" key={question} delay={index * 0.05}>
                <h3>{question}</h3>
                <p>{answer}</p>
              </Reveal>
            ))}
          </div>
          <Reveal delay={0.25}>
            <div className="notice-box" style={{ marginTop: 28 }}>
              <AlertTriangle size={17} />
              <span>
                <strong>Medical disclaimer:</strong> BloodBridge is a coordination platform, not a
                medical service. Always follow the advice of qualified clinicians and your hospital
                blood bank.
              </span>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <Reveal className="cta-strip">
            <div>
              <h2><Droplets size={27} style={{ verticalAlign: '-4px', marginRight: 8 }} /> Ready to help?</h2>
              <p>Register as a donor or submit a request — both take only a few minutes.</p>
            </div>
            <div className="flex gap-12" style={{ flexWrap: 'wrap' }}>
              <Button to="/register-donor">Become a Donor</Button>
              <Button to="/request-blood" variant="outline">Request Blood</Button>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
