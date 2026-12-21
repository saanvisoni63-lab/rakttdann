import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight, PhoneCall, Droplets, Search, UserPlus, Send, HeartHandshake,
  MapPin, BadgeCheck, ClipboardList, Activity, ShieldCheck, Siren,
  UsersRound, FileHeart, CheckCircle2, Quote, MessageSquare,
} from 'lucide-react';
import Reveal from '../components/Reveal';
import Loading from '../components/Loading';
import StatCounter from '../components/StatCounter';
import BloodGroupCard from '../components/BloodGroupCard';
import RequestCard from '../components/RequestCard';
import Button from '../components/Button';
import { statsApi, requestApi, donorApi, testimonialApi } from '../services/api';
import { BLOOD_GROUPS, initials, relativeTime } from '../utils/format';
import { useAuth } from '../context/AuthContext';

const steps = [
  { icon: UserPlus, title: 'Register as a donor', text: 'Create a private profile with your blood group and location. Your personal details stay protected.' },
  { icon: Search, title: 'Search compatible donors', text: 'Filter by blood group, city, state and availability to find people who can help.' },
  { icon: Send, title: 'Send a blood request', text: 'Submit a request with hospital details and get a unique tracking ID instantly.' },
  { icon: HeartHandshake, title: 'Connect and save lives', text: 'Matching donors are notified in real time. Track every step until the request is fulfilled.' },
];

const features = [
  { icon: MapPin, title: 'Location-based discovery', text: 'Find donors in your city and nearby PIN codes instead of searching blindly.' },
  { icon: BadgeCheck, title: 'Verified donor profiles', text: 'Admin-reviewed profiles and explicit consent controls keep the network trustworthy.' },
  { icon: ClipboardList, title: 'Easy blood requests', text: 'A clear, guided form with a tracking ID and status updates from submission to fulfilment.' },
  { icon: Activity, title: 'Real-time request status', text: 'Follow each request through pending, contacted and fulfilled states with a full history.' },
];

export default function Home() {
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [availability, setAvailability] = useState({});
  const [requests, setRequests] = useState([]);
  const [recentDonors, setRecentDonors] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [testimonialsLoaded, setTestimonialsLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    statsApi.get()
      .then(({ data }) => {
        if (!active) return;
        setStats(data.stats);
        setAvailability(data.availabilityByGroup || {});
      })
      .catch(() => {});
    requestApi.public({ limit: 3 })
      .then(({ data }) => active && setRequests(data.results))
      .catch(() => {});
    donorApi.recent()
      .then(({ data }) => active && setRecentDonors(data.donors))
      .catch(() => {});
    testimonialApi.list({ limit: 6 })
      .then(({ data }) => {
        if (!active) return;
        setTestimonials(data.results || []);
        setTestimonialsLoaded(true);
      })
      .catch(() => { if (active) setTestimonialsLoaded(true); });
    return () => { active = false; };
  }, []);

  const heroGroup = reduced
    ? {}
    : {
        initial: 'hidden',
        animate: 'show',
        transition: { staggerChildren: 0.085, delayChildren: 0.04 },
      };

  const heroChild = reduced
    ? {}
    : {
        variants: {
          hidden: { opacity: 0, y: 18 },
          show: {
            opacity: 1,
            y: 0,
            transition: { duration: 0.55, ease: [0.2, 0.8, 0.2, 1] },
          },
        },
      };

  const statItems = [
    { icon: UsersRound, value: stats?.registeredDonors ?? null, label: 'Registered donors' },
    { icon: FileHeart, value: stats?.bloodRequests ?? null, label: 'Blood requests' },
    { icon: HeartHandshake, value: stats?.livesConnected ?? null, label: 'Lives connected' },
    { icon: Droplets, value: stats?.successfulDonations ?? null, label: 'Successful donations' },
  ];

  return (
    <>
      {/* Hero */}
      <section className="hero">
        <span className="hero-orb hero-orb-a" aria-hidden="true" />
        <span className="hero-orb hero-orb-b" aria-hidden="true" />
        <div className="container hero-grid">
          <motion.div className="hero-copy" {...heroGroup}>
            <motion.div {...heroChild}>
              <span className="hero-tag">
                <span className="live-dot" /> India's voluntary donor network
              </span>
            </motion.div>
            <motion.h1 {...heroChild}>
              Donate Blood.
              <span className="accent">Save Lives.</span>
            </motion.h1>
            <motion.p className="hero-sub" {...heroChild}>
              Connecting voluntary blood donors with people who need them. Every drop matters.
              Every donor makes a difference.
            </motion.p>
            <motion.div className="hero-actions" {...heroChild}>
              <Button to="/find-donors" size="lg" icon={ArrowRight}>Find Blood Donors</Button>
              <Button to="/register-donor" size="lg" variant="outline" icon={UserPlus}>Become a Donor</Button>
            </motion.div>
            <motion.div className="hero-trust" {...heroChild}>
              <div className="hero-trust-text">
                <strong>
                  {stats ? `${stats.registeredDonors.toLocaleString('en-IN')} donors in the network` : 'Live donor network'}
                </strong>
                Verified profiles · Privacy-first contact
              </div>
            </motion.div>
          </motion.div>

          <motion.div
            className="hero-visual"
            initial={reduced ? false : { opacity: 0, scale: 0.96, x: 24 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.16, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <div className="hero-visual-glass">
              <img src="/images/hero-donation.jpg" alt="Voluntary blood donor at a donation camp" />
              <div className="hero-visual-overlay" />
              <div className="hero-top-badge"><CheckCircle2 size={14} /> Voluntary · Verified</div>
              <div className="hero-float-card">
                <div className="hero-float-icon"><ShieldCheck size={20} /></div>
                <div>
                  <strong>Donor privacy first</strong>
                  <span>Contact shared only with consent</span>
                </div>
              </div>
              <div className="hero-mini-stat">
                <span className="hero-mini-stat-label">Ready to help</span>
                <strong>{stats ? stats.registeredDonors.toLocaleString('en-IN') : '—'}</strong>
                <span>registered donors</span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Statistics */}
      <section className="stats-band">
        <div className="container stats-grid">
          {statItems.map((item, index) => (
            <Reveal className="stat-item" key={item.label} delay={index * 0.07}>
              <div className="stat-icon"><item.icon size={21} /></div>
              <div>
                <div className="stat-number"><StatCounter value={item.value} /></div>
                <div className="stat-label">{item.label}</div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="section">
        <div className="container">
          <Reveal className="section-head center">
            <span className="eyebrow">How it works</span>
            <h2 className="section-title">Four simple steps to make a difference</h2>
            <p className="section-subtitle">
              From registration to connection — a clear path designed around real people and real needs.
            </p>
          </Reveal>
          <div className="steps-grid">
            {steps.map((step, index) => (
              <Reveal className="card step-card" key={step.title} delay={index * 0.08}>
                <div className="step-num">0{index + 1}</div>
                <div className="step-icon"><step.icon size={21} /></div>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Blood groups */}
      <section className="section section-tint">
        <div className="container">
          <Reveal className="section-head center">
            <span className="eyebrow">Blood groups</span>
            <h2 className="section-title">Find the right match, faster</h2>
            <p className="section-subtitle">Choose a blood group to see registered donors near you.</p>
          </Reveal>
          <div className="groups-grid">
            {BLOOD_GROUPS.map((group, index) => (
              <BloodGroupCard
                key={group}
                group={group}
                index={index}
                count={availability[group]}
                onClick={(selected) => navigate(`/find-donors?bloodGroup=${encodeURIComponent(selected)}`)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Emergency */}
      <section className="emergency">
        <img className="emergency-bg" src="/images/donation-drive.jpg" alt="" aria-hidden="true" />
        <div className="container emergency-inner">
          <Reveal>
            <span className="eyebrow light"><Siren size={14} /> Emergency blood request</span>
            <h2>Need blood urgently? Help is one request away.</h2>
            <p>
              Submit your requirement with hospital details and we'll notify matching available
              donors near you immediately. Every minute counts.
            </p>
          </Reveal>
          <Reveal delay={0.12} className="emergency-actions">
            <Button to="/request-blood" variant="white" size="lg" icon={ArrowRight}>
              Request Blood Now
            </Button>
            <span className="emergency-phone">
              <PhoneCall size={13} style={{ verticalAlign: '-2px', marginRight: 6 }} />
              For critical cases, call your hospital's blood bank directly.
            </span>
          </Reveal>
        </div>
      </section>

      {/* Why choose */}
      <section className="section">
        <div className="container">
          <Reveal className="section-head">
            <span className="eyebrow">Why BloodBridge</span>
            <h2 className="section-title">Built for trust, designed for speed</h2>
            <p className="section-subtitle">
              A focused platform that respects donor privacy while making requests easier to manage.
            </p>
          </Reveal>
          <div className="grid-4">
            {features.map((feature, index) => (
              <Reveal className="card feature-card" key={feature.title} delay={index * 0.07}>
                <div className="feature-icon"><feature.icon size={22} /></div>
                <h3>{feature.title}</h3>
                <p>{feature.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Recent requests */}
      {requests.length > 0 && (
        <section className="section section-tint">
          <div className="container">
            <Reveal className="flex-between" style={{ marginBottom: 32 }}>
              <div>
                <span className="eyebrow">Community activity</span>
                <h2 className="section-title" style={{ fontSize: 34 }}>Recent blood requests</h2>
              </div>
              <Link to="/find-donors" className="link-arrow">Browse donors <ArrowRight size={15} /></Link>
            </Reveal>
            <div className="grid-3">
              {requests.map((request, index) => (
                <Reveal key={request.id} delay={index * 0.08}>
                  <RequestCard request={request} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}



      {/* Recently registered donors */}
      {recentDonors.length > 0 && (
        <section className="section">
          <div className="container">
            <Reveal className="section-head center">
              <span className="eyebrow">Community</span>
              <h2 className="section-title">Recently joined donors</h2>
              <p className="section-subtitle">Real profiles from people who volunteered to help.</p>
            </Reveal>
            <div className="grid-4">
              {recentDonors.map((donor, index) => (
                <Reveal className="card donor-spotlight" key={donor.id} delay={index * 0.07}>
                  <div className="donor-spotlight-avatar">{donor.name.slice(0, 1).toUpperCase()}</div>
                  <strong>{donor.name}</strong>
                  <span className="donor-spotlight-group">{donor.bloodGroup}</span>
                  <p>{donor.city ? `${donor.city}, ${donor.state}` : donor.state}</p>
                  <span className={`pill pill-${donor.isAvailable ? 'green' : 'grey'}`}>
                    {donor.isAvailable ? 'Available' : 'Unavailable'}
                  </span>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Community trust */}
      <section className="section section-tint">
        <div className="container">
          <Reveal className="section-head center">
            <span className="eyebrow">Community trust</span>
            <h2 className="section-title">Built around what donors care about</h2>
            <p className="section-subtitle">Clear safeguards that make volunteering simple and safe.</p>
          </Reveal>
          <div className="grid-3">
            <Reveal className="card testimonial-card" delay={0}>
              <div className="testimonial-icon"><ShieldCheck size={22} /></div>
              <h3>Explicit consent</h3>
              <p>Your contact information is never shown in search results and is available only when you opt in.</p>
            </Reveal>
            <Reveal className="card testimonial-card" delay={0.08}>
              <div className="testimonial-icon"><BadgeCheck size={22} /></div>
              <h3>Verified profiles</h3>
              <p>Administrators review donor profiles, and verification status is shown on every public profile.</p>
            </Reveal>
            <Reveal className="card testimonial-card" delay={0.16}>
              <div className="testimonial-icon"><Activity size={22} /></div>
              <h3>Transparent requests</h3>
              <p>Every request has a tracking ID and status history, so requesters always know what is happening.</p>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Community stories — real, moderator-approved submissions only */}
      <section className="section testimonial-section">
        <div className="container">
          <Reveal className="section-head center">
            <span className="eyebrow">Testimonials</span>
            <h2 className="section-title">Experiences from our community</h2>
            <p className="section-subtitle">
              Stories shared by BloodBridge members and approved by our moderators.
            </p>
          </Reveal>

          {!testimonialsLoaded ? (
            <Loading text="Loading community stories..." />
          ) : testimonials.length > 0 ? (
            <div className="grid-3 story-grid">
              {testimonials.map((story, index) => (
                <Reveal className="card testi-card story-card" key={story.id} delay={index * 0.08}>
                  <Quote className="story-quote-icon" size={26} aria-hidden="true" />
                  <p className="testi-text story-quote">“{story.quote}”</p>
                  <div className="testi-author story-author">
                    <div className="testi-avatar">{initials(story.name)}</div>
                    <div>
                      <strong>{story.name}</strong>
                      <span className="story-role">{story.role}</span>
                      <time className="story-date" dateTime={story.createdAt}>
                        {relativeTime(story.createdAt)}
                      </time>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          ) : (
            <Reveal className="story-empty">
              <span className="story-empty-icon"><MessageSquare size={24} aria-hidden="true" /></span>
              <h3>No stories shared yet</h3>
              <p>
                Once members share their experiences and our team approves them, you'll read them here.
              </p>
              <Link to={user ? '/dashboard?tab=stories' : '/login'} className="btn btn-primary btn-sm">
                {user ? 'Share your story' : 'Log in to share yours'} <ArrowRight size={14} />
              </Link>
            </Reveal>
          )}
        </div>
      </section>

      {/* Closing CTA */}
      <section className="section-sm">
        <div className="container">
          <Reveal className="cta-strip">
            <div>
              <h2>One donation can give someone another tomorrow.</h2>
              <p>Register as a voluntary donor or share a request with the community today.</p>
            </div>
            <div className="flex gap-12" style={{ flexWrap: 'wrap' }}>
              <Button to="/register-donor" icon={Droplets}>Become a Donor</Button>
              <Button to="/request-blood" variant="outline" icon={Send}>Request Blood</Button>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
