import { Router } from 'express';
import { createPoll, deletePoll, findPoll, getPoll, listPolls, updatePoll } from '../controllers/pollController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireAdmin } from '../middleware/roleMiddleware.js';

export default function pollRoutes(config) {
  const router = Router();
  router.use(requireAuth(config));
  router.get('/', listPolls());
  router.post('/', requireAdmin, createPoll());
  router.get('/:id', findPoll, getPoll());
  router.put('/:id', findPoll, requireAdmin, updatePoll());
  router.patch('/:id', findPoll, requireAdmin, updatePoll({ partial: true }));
  router.delete('/:id', findPoll, requireAdmin, deletePoll());
  return router;
}
