import jwt from 'jsonwebtoken';
import { parse as parseCookie } from 'cookie';

export const AUTH_COOKIE_NAME = 'votepulse_token';
export const JWT_ISSUER = 'votepulse-api';
export const JWT_AUDIENCE = 'votepulse-client';

export function readAuthCookie(request) {
  try {
    return parseCookie(request.headers.cookie ?? '')[AUTH_COOKIE_NAME];
  } catch {
    return undefined;
  }
}

export function createAuthCookieOptions(config) {
  return {
    httpOnly: true,
    secure: config.cookieSecure,
    sameSite: config.cookieSameSite,
    path: '/api',
    maxAge: config.jwtCookieMaxAgeMs ?? 60 * 60 * 1000,
  };
}

export function createClearCookieOptions(config) {
  const { maxAge: _maxAge, ...options } = createAuthCookieOptions(config);
  return options;
}

export function signAuthToken(user, config) {
  return jwt.sign({ role: user.role }, config.jwtSecret, {
    subject: user.id,
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
    expiresIn: config.jwtExpiresIn ?? '1h',
    algorithm: 'HS256',
  });
}

export function verifyAuthToken(token, config) {
  return jwt.verify(token, config.jwtSecret, {
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
    algorithms: ['HS256'],
  });
}

export function toPublicUser(user) {
  return {
    id: user.id ?? user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
  };
}

