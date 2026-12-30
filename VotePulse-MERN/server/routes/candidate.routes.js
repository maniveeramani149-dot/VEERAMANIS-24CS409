
import { Router } from 'express';
import {
  createCandidate,
  deleteCandidate,
  getCandidate,
  listCandidates,
  updateCandidate,
  validateIds,
} from '../controllers/candidateController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireAdmin } from '../middleware/roleMiddleware.js';

export default function candidateRoutes(config) {
  const router = Router();

  router.use(requireAuth(config));

  router.get('/:pollId/candidates', validateIds, listCandidates());
  router.get('/:pollId/candidates/:candidateId', validateIds, getCandidate());
  router.post('/:pollId/candidates', validateIds, requireAdmin, createCandidate());
  router.put('/:pollId/candidates/:candidateId', validateIds, requireAdmin, updateCandidate());
  router.patch('/:pollId/candidates/:candidateId', validateIds, requireAdmin, updateCandidate());
  router.delete('/:pollId/candidates/:candidateId', validateIds, requireAdmin, deleteCandidate());

  return router;
}
