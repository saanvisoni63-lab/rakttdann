import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import sanitize from 'mongo-sanitize';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { connectDB, disconnectDB } from './config/db.js';
import { notFoundHandler, errorHandler } from './middleware/errorMiddleware.js';

import authRoutes from './routes/authRoutes.js';
import donorRoutes from './routes/donorRoutes.js';
import requestRoutes from './routes/requestRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import statsRoutes from './routes/statsRoutes.js';
import contactRoutes from './routes/contactRoutes.js';
import testimonialRoutes from './routes/testimonialRoutes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// dotenv/config reads from cwd; also load the server-local .env explicitly so
// `npm run dev` works from either the root or server directory.
if (!process.env.JWT_SECRET) {
  const result = (await import('dotenv')).config({ path: path.join(__dirname, '.env') });
  if (result.error) console.warn('[config] No server/.env file found; using process environment.');
}

const app = express();
const PORT = Number(process.env.PORT || 5000);

app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

const allowedOrigins = [
  process.env.CLIENT_URL,
  'http://localhost:5173',
  'http://127.0.0.1:5173',
].filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin) || process.env.NODE_ENV === 'development') {
        return callback(null, true);
      }
      callback(new Error('This origin is not allowed by CORS.'));
    },
    credentials: true,
  }),
);

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 800,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests. Please try again shortly.' },
});
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  skipSuccessfulRequests: false,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many login attempts. Please try again shortly.' },
});

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Strip NoSQL operator keys from all user-supplied data.
app.use((req, res, next) => {
  if (req.body && typeof req.body === 'object') sanitize(req.body);
  if (req.query && typeof req.query === 'object') sanitize(req.query);
  if (req.params && typeof req.params === 'object') sanitize(req.params);
  next();
});

app.use('/api', apiLimiter);
app.get('/health', (req, res) =>
  res.status(200).json({ success: true, status: 'healthy', uptime: process.uptime() }),
);
app.get('/api/health', (req, res) => res.status(200).json({ success: true }));

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/donors', donorRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/testimonials', testimonialRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

try {
  await connectDB();
  const server = app.listen(PORT, () => {
    console.info(`[server] BloodBridge API running on http://localhost:${PORT}`);
  });
  const shutdown = async (signal) => {
    console.info(`[server] ${signal} received. Closing connections...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
} catch (error) {
  console.error('[server] Failed to start:', error);
  process.exit(1);
}
