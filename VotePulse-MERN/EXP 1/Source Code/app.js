import candidateRoutes from './routes/candidate.routes.js';
import cors from 'cors';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import healthRoutes from './routes/health.routes.js';
import authRoutes from './routes/auth.routes.js';
import pollRoutes from './routes/poll.routes.js';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';

export function createApp(config) {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: config.corsOrigin, credentials: true }));
  app.use(express.json({ limit: '100kb' }));
  app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, limit: 100 }));
  app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: 'draft-8', legacyHeaders: false }));
  app.use('/api/auth', authRoutes(config));
  app.use('/api/polls', candidateRoutes(config));
  app.use('/api', healthRoutes);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
