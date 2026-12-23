import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { sanitizeRequest } from './middleware/sanitize.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import documentRoutes from './routes/documentRoutes.js';
import tripRoutes from './routes/tripRoutes.js';
import reminderRoutes from './routes/reminderRoutes.js';
import destinationRoutes from './routes/destinationRoutes.js';
import ticketRoutes from './routes/ticketRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import { triggerCronReminders } from './controllers/reminderController.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(helmet());

  const allowedOrigin = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');
  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin) return cb(null, true);
        if (origin.replace(/\/$/, '') === allowedOrigin || process.env.NODE_ENV === 'test') {
          return cb(null, true);
        }
        return cb(new Error('CORS policy blocked this origin'));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(sanitizeRequest);

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: process.env.NODE_ENV === 'test' ? 1000 : 40,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many authentication requests; please try again shortly.' },
  });

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: process.env.NODE_ENV === 'test' ? 5000 : 300,
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.use('/api/auth', authLimiter, authRoutes);
  app.use('/api', apiLimiter);

  app.get('/api/health', (_req, res) => {
    res.json({
      success: true,
      status: 'healthy',
      service: 'Smart Visa & Travel Document Tracker API',
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/cron/run', triggerCronReminders);
  app.use('/api/documents', documentRoutes);
  app.use('/api/trips', tripRoutes);
  app.use('/api/reminders', reminderRoutes);
  app.use('/api/destinations', destinationRoutes);
  app.use('/api/tickets', ticketRoutes);
  app.use('/api/admin', adminRoutes);

  app.use((_req, res) => {
    res.status(404).json({ success: false, message: 'API route not found' });
  });

  app.use(errorHandler);
  return app;
}

const app = createApp();
export default app;
