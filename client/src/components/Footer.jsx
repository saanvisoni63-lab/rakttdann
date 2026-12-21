import { Link } from 'react-router-dom';
import { ArrowUpRight, ShieldCheck, HeartPulse, Info } from 'lucide-react';
import Logo from './Logo';
import Reveal from './Reveal';

const quickLinks = [
  ['Find Donors', '/find-donors'],
  ['Request Blood', '/request-blood'],
  ['Become a Donor', '/register-donor'],
  ['Track a Request', '/track'],
  ['About Us', '/about'],
  ['Contact', '/contact'],
];

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-top">
          <Reveal className="footer-about">
            <Logo light />
            <p>
              A voluntary donor network connecting people who need blood with verified donors
              nearby. Built to make every donation count — transparently and respectfully.
            </p>
          </Reveal>

          <Reveal className="footer-col" delay={0.06}>
            <h4>Quick links</h4>
            <ul>
              {quickLinks.map(([label, to]) => (
                <li key={to}><Link to={to}>{label}</Link></li>
              ))}
            </ul>
          </Reveal>

          <Reveal className="footer-col" delay={0.12}>
            <h4>Information</h4>
            <ul>
              <li><Link to="/about#mission">Our mission</Link></li>
              <li><Link to="/about#how-it-works">How it works</Link></li>
              <li><Link to="/about#donation-matters">Why donation matters</Link></li>
              <li><Link to="/register-donor">Eligibility & screening</Link></li>
              <li><Link to="/privacy">Privacy policy</Link></li>
              <li><Link to="/terms">Terms of service</Link></li>
            </ul>
          </Reveal>

        </div>

        <Reveal className="footer-trust" delay={0.2}>
          <span><ShieldCheck size={16} /> Privacy-first donor search</span>
          <span><HeartPulse size={16} /> Voluntary giving only</span>
          <span><Info size={16} /> Screening by licensed blood banks</span>
        </Reveal>

        <Reveal className="footer-bottom" delay={0.24}>
          <span>© {new Date().getFullYear()} BloodBridge. All rights reserved.</span>
          <div className="footer-links-inline">
            <Link to="/privacy">Privacy</Link>
            <Link to="/terms">Terms</Link>
            <Link to="/contact">Contact <ArrowUpRight size={12} /></Link>
          </div>
        </Reveal>
      </div>
    </footer>
  );
}
