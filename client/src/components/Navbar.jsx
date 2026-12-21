import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Menu, X, ArrowRight, ChevronDown, LayoutDashboard, ShieldCheck, LogOut, UserRound,
} from 'lucide-react';
import Logo from './Logo';
import { useAuth } from '../context/AuthContext';
import { initials } from '../utils/format';

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/find-donors', label: 'Find Donors' },
  { to: '/request-blood', label: 'Request Blood' },
  { to: '/register-donor', label: 'Become a Donor' },
  { to: '/about', label: 'About Us' },
  { to: '/contact', label: 'Contact' },
];

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const reduced = useReducedMotion();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const menuRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setUserOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onClick = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setUserOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  useEffect(() => {
    document.body.classList.toggle('no-scroll', mobileOpen);
    return () => document.body.classList.remove('no-scroll');
  }, [mobileOpen]);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <>
      <motion.div
        className="announce"
        initial={reduced ? false : { opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduced ? 0 : 0.3, ease: 'easeOut' }}
      >
        <div className="container">
          <span className="announce-item">
            <ShieldCheck size={13} /> A voluntary network with privacy-first contact sharing
          </span>
          <div className="announce-actions">
            <Link to="/track" className="announce-link">Track a request</Link>
            <Link to="/register-donor" className="announce-cta announce-secondary">
              Become a Donor <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      </motion.div>

      <motion.header
        className={`navbar${scrolled ? ' scrolled' : ''}`}
        initial={reduced ? false : { opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduced ? 0 : 0.38, delay: reduced ? 0 : 0.08, ease: [0.2, 0.8, 0.2, 1] }}
      >
        <div className="container nav-inner">
          <Logo />

          <nav aria-label="Primary navigation">
            <ul className="nav-links">
              {links.map((link) => (
                <li key={link.to}>
                  <NavLink
                    to={link.to}
                    end={link.end}
                    className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
                  >
                    {link.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="nav-actions" ref={menuRef}>
            {isAuthenticated ? (
              <div className="nav-user-wrap">
                <button
                  className="avatar-btn"
                  onClick={() => setUserOpen((open) => !open)}
                  aria-expanded={userOpen}
                  aria-label="Account menu"
                >
                  {initials(user.name)}
                </button>
                <AnimatePresence>
                  {userOpen && (
                    <motion.div
                      className="user-menu"
                      initial={{ opacity: 0, y: -8, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.98 }}
                      transition={{ duration: 0.18 }}
                    >
                      <div className="user-menu-head">
                        <strong>{user.name}</strong>
                        <span>{user.email}</span>
                      </div>
                      <Link to="/dashboard"><LayoutDashboard size={15} /> Dashboard</Link>
                      {isAdmin && <Link to="/admin"><ShieldCheck size={15} /> Admin console</Link>}
                      <Link to="/dashboard?tab=profile"><UserRound size={15} /> My profile</Link>
                      <button onClick={handleLogout}><LogOut size={15} /> Log out</button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <div className="desktop-actions flex gap-8">
                <Link to="/login" className="btn btn-ghost btn-sm">Log in</Link>
                <Link to="/register" className="btn btn-primary btn-sm">Register</Link>
              </div>
            )}
            <button
              className="mobile-toggle"
              onClick={() => setMobileOpen((open) => !open)}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={mobileOpen ? 'close' : 'menu'}
                  className="mobile-toggle-icon"
                  initial={reduced ? false : { opacity: 0, rotate: -45, scale: 0.7 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={reduced ? { opacity: 1 } : { opacity: 0, rotate: 45, scale: 0.7 }}
                  transition={{ duration: reduced ? 0 : 0.16 }}
                >
                  {mobileOpen ? <X size={20} /> : <Menu size={20} />}
                </motion.span>
              </AnimatePresence>
            </button>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {mobileOpen && (
            <motion.div
              className="mobile-menu"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.24, ease: 'easeOut' }}
            >
              <div className="container mobile-menu-inner">
                {links.map((link) => (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    end={link.end}
                    className={({ isActive }) => (isActive ? 'active' : '')}
                  >
                    {link.label} <ChevronDown size={15} style={{ transform: 'rotate(-90deg)' }} />
                  </NavLink>
                ))}
                <Link to="/dashboard"><LayoutDashboard size={15} /> Dashboard</Link>
                {isAdmin && <Link to="/admin"><ShieldCheck size={15} /> Admin console</Link>}
                <div className="mobile-menu-actions">
                  {isAuthenticated ? (
                    <button className="btn btn-outline" onClick={handleLogout}>Log out</button>
                  ) : (
                    <>
                      <Link to="/login" className="btn btn-ghost">Log in</Link>
                      <Link to="/register" className="btn btn-primary">Register</Link>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.header>
    </>
  );
}
