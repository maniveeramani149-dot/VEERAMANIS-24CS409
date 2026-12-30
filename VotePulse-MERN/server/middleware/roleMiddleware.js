import { errorResponse } from '../utils/responses.js';

export function requireRole(...roles) {
  return (request, response, next) => {
    if (!request.user) return errorResponse(response, 401, 'Authentication required.');
    if (!roles.includes(request.user.role)) return errorResponse(response, 403, 'You are not authorized to access this resource.');
    next();
  };
}

export const requireAdmin = requireRole('admin');
export const requireVoter = requireRole('voter');

