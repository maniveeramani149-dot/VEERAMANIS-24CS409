import { Router } from 'express';
import { login, logout, me, register } from '../controllers/authController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

export default function authRoutes(config) {
  const router = Router();
  router.post('/register', register(config));
  router.post('/login', login(config));
  router.get('/me', requireAuth(config), me);
  router.post('/logout', logout(config));
  return router;
}

