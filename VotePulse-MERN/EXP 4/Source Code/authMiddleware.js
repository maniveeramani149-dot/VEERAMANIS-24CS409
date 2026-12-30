import User from '../models/user.model.js';
import { readAuthCookie, toPublicUser, verifyAuthToken } from '../utils/auth.js';
import { asyncHandler, errorResponse } from '../utils/responses.js';

export function requireAuth(config) {
  return asyncHandler(async (request, response, next) => {
    const cookieToken = readAuthCookie(request);
    const header = request.get('authorization');
    const bearerToken = header?.match(/^Bearer ([^\s]+)$/i)?.[1];
    if (header && !bearerToken) return errorResponse(response, 401, 'Authentication required.');
    if (cookieToken && bearerToken && cookieToken !== bearerToken) {
      return errorResponse(response, 401, 'Authentication required.');
    }
    const token = cookieToken ?? bearerToken;
    if (!token) return errorResponse(response, 401, 'Authentication required.');

    let payload;
    try {
      payload = verifyAuthToken(token, config);
    } catch {
      return errorResponse(response, 401, 'Invalid or expired authentication token.');
    }
    if (!payload.sub) return errorResponse(response, 401, 'Invalid or expired authentication token.');

    let user;
    try {
      user = await User.findById(payload.sub);
    } catch (error) {
      if (error?.name === 'CastError') return errorResponse(response, 401, 'Invalid or expired authentication token.');
      throw error;
    }
    if (!user || !user.isActive || user.role !== payload.role) {
      return errorResponse(response, 401, 'Account is unavailable.');
    }
    request.user = toPublicUser(user);
    next();
  });
}

