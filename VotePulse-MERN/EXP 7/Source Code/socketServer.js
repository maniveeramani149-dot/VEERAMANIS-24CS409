import { Server } from 'socket.io';
import User from '../models/user.model.js';
import { readAuthCookie, toPublicUser, verifyAuthToken } from '../utils/auth.js';

export const SOCKET_PATH = '/api/socket.io';

export function pollEventView(poll) {
  const value = poll?.toObject ? poll.toObject() : poll;
  return {
    _id: String(value._id),
    title: value.title,
    description: value.description ?? '',
    category: value.category,
    status: value.status,
    startsAt: value.startsAt,
    endsAt: value.endsAt,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
  };
}

export function attachSocketServer(httpServer, config) {
  const io = new Server(httpServer, {
    path: SOCKET_PATH,
    cors: { origin: config.corsOrigin, credentials: true, methods: ['GET', 'POST'] },
  });

  io.use(async (socket, next) => {
    const request = { headers: socket.handshake.headers };
    const cookieToken = readAuthCookie(request);
    const authorization = socket.handshake.headers.authorization;
    const bearerToken = authorization?.match(/^Bearer ([^\s]+)$/i)?.[1];
    if ((authorization && !bearerToken) || (cookieToken && bearerToken && cookieToken !== bearerToken)) {
      return next(new Error('Authentication required.'));
    }
    const token = cookieToken ?? bearerToken;
    if (!token) return next(new Error('Authentication required.'));

    try {
      const payload = verifyAuthToken(token, config);
      if (!payload.sub) return next(new Error('Authentication required.'));
      const user = await User.findById(payload.sub);
      if (!user || !user.isActive || user.role !== payload.role) {
        return next(new Error('Authentication required.'));
      }
      socket.data.user = toPublicUser(user);
      const remainingMs = Math.max(0, (payload.exp * 1000) - Date.now());
      socket.data.expiryTimer = setTimeout(() => socket.disconnect(true), remainingMs);
      return next();
    } catch {
      return next(new Error('Authentication required.'));
    }
  });

  io.on('connection', (socket) => {
    socket.join('authenticated-users');
    socket.on('disconnect', () => clearTimeout(socket.data.expiryTimer));
  });

  return io;
}

export function publishPollEvent(io, eventName, poll) {
  if (!io) return;
  if (eventName === 'poll:deleted') {
    io.to('authenticated-users').emit(eventName, { pollId: String(poll._id ?? poll) });
    return;
  }
  io.to('authenticated-users').emit(eventName, { poll: pollEventView(poll) });
}
