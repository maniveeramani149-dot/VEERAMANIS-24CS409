import candidateRoutes from './routes/candidate.routes.js';
import cors from 'cors';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import healthRoutes from './routes/health.routes.js';
import authRoutes from './routes/auth.routes.js';
import pollRoutes from './routes/poll.routes.js';
import mongoose from 'mongoose';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';

export function createApp(config) {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: config.corsOrigin, credentials: true }));
  app.use(express.json({ limit: '100kb' }));
  app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, limit: 100 }));
  app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: 'draft-8', legacyHeaders: false }));
  app.use('/api/auth/me', requireDatabase);
  app.use('/api/auth', authRoutes(config));
  app.use('/api/polls', requireDatabase, pollRoutes(config));
  app.use('/api/polls', requireDatabase, candidateRoutes(config));
  app.use('/api', healthRoutes);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

function requireDatabase(_request, response, next) {
  if (mongoose.connection.readyState === 1) return next();
  return response.status(503).json({ error: 'Database unavailable', message: 'MongoDB is not connected.' });
}
