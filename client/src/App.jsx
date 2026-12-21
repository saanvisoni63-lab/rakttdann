import { lazy, Suspense } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Toaster } from 'react-hot-toast';

import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Loading from './components/Loading';
import PageTransition from './components/PageTransition';
import ProtectedRoute from './components/ProtectedRoute';
import ScrollToTop from './components/ScrollToTop';

const Home = lazy(() => import('./pages/Home'));
const FindDonors = lazy(() => import('./pages/FindDonors'));
const DonorProfile = lazy(() => import('./pages/DonorProfile'));
const DonorRegistration = lazy(() => import('./pages/DonorRegistration'));
const BloodRequest = lazy(() => import('./pages/BloodRequest'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const About = lazy(() => import('./pages/About'));
const Contact = lazy(() => import('./pages/Contact'));
const TrackRequest = lazy(() => import('./pages/TrackRequest'));
const RequestDetails = lazy(() => import('./pages/RequestDetails'));
const NotFound = lazy(() => import('./pages/NotFound'));
const Privacy = lazy(() =>
  import('./pages/Legal').then(({ default: Legal }) => ({ default: () => <Legal type="privacy" /> })),
);
const Terms = lazy(() =>
  import('./pages/Legal').then(({ default: Legal }) => ({ default: () => <Legal type="terms" /> })),
);

const page = (Component) => (
  <PageTransition>
    <Suspense fallback={<Loading text="Loading page..." />}>
      <Component />
    </Suspense>
  </PageTransition>
);

function RouteProgress({ path }) {
  const reduced = useReducedMotion();
  if (reduced) return null;
  return (
    <div className="route-progress" aria-hidden="true">
      <motion.span
        key={path}
        initial={{ scaleX: 0, opacity: 1 }}
        animate={{ scaleX: 1, opacity: 0 }}
        transition={{
          scaleX: { duration: 0.55, ease: 'easeOut' },
          opacity: { duration: 0.3, delay: 0.3 },
        }}
      />
    </div>
  );
}

export default function App() {
  const location = useLocation();
  const hideFooter =
    location.pathname.startsWith('/dashboard') ||
    location.pathname === '/admin' ||
    ['/login', '/register', '/forgot-password', '/reset-password'].includes(location.pathname);

  return (
    <>
      <ScrollToTop />
      <RouteProgress path={location.pathname} />
      <Navbar />
      <AnimatePresence mode="wait" initial={false}>
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={page(Home)} />
          <Route path="/find-donors" element={page(FindDonors)} />
          <Route path="/donors/:id" element={page(DonorProfile)} />
          <Route path="/register-donor" element={page(DonorRegistration)} />
          <Route
            path="/request-blood"
            element={<ProtectedRoute>{page(BloodRequest)}</ProtectedRoute>}
          />
          <Route path="/login" element={page(Login)} />
          <Route path="/register" element={page(Register)} />
          <Route path="/forgot-password" element={page(ForgotPassword)} />
          <Route path="/reset-password" element={page(ResetPassword)} />
          <Route path="/dashboard" element={<ProtectedRoute>{page(Dashboard)}</ProtectedRoute>} />
          <Route
            path="/admin"
            element={<ProtectedRoute roles={['admin']}>{page(AdminDashboard)}</ProtectedRoute>}
          />
          <Route path="/about" element={page(About)} />
          <Route path="/contact" element={page(Contact)} />
          <Route path="/track" element={page(TrackRequest)} />
          <Route path="/track/:requestId" element={page(TrackRequest)} />
          <Route path="/requests/:id" element={<ProtectedRoute>{page(RequestDetails)}</ProtectedRoute>} />
          <Route path="/privacy" element={page(Privacy)} />
          <Route path="/terms" element={page(Terms)} />
          <Route path="*" element={page(NotFound)} />
        </Routes>
      </AnimatePresence>
      {!hideFooter && <Footer />}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3800,
          style: {
            border: '1px solid #f7d5d9',
            borderRadius: '12px',
            fontFamily: 'Inter, sans-serif',
            fontSize: '13.5px',
            color: '#241a1d',
            boxShadow: '0 18px 45px rgba(112,19,38,.14)',
          },
          success: { iconTheme: { primary: '#177245', secondary: '#fff' } },
          error: { iconTheme: { primary: '#C71932', secondary: '#fff' } },
        }}
      />
    </>
  );
}
