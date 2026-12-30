import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/user.model.js';
import { createApp } from '../app.js';
import { loadConfig } from '../config/env.js';
import {
  AUTH_COOKIE_NAME,
  createAuthCookieOptions,
  createClearCookieOptions,
  signAuthToken,
  toPublicUser,
  verifyAuthToken,
} from '../utils/auth.js';
import { requireAdmin, requireVoter } from '../middleware/roleMiddleware.js';
import { DUMMY_PASSWORD_HASH } from '../utils/password.js';
import { assertTestDatabaseUri } from './integration-safety.js';

const config = loadConfig({ JWT_SECRET: 'test-secret-that-is-long-enough-123456789', JWT_EXPIRES_IN: '1h' });

test('User schema excludes password hashes from normal queries and retains Phase 2 role constraints', () => {
  assert.equal(User.schema.path('passwordHash').options.select, false);
  assert.deepEqual(User.schema.path('role').enumValues, ['voter', 'admin']);
  assert.equal(User.schema.path('role').options.default, 'voter');
  assert.equal(User.schema.indexes().some(([keys, options]) => keys.email === 1 && options.unique), true);
});

test('integration database guard accepts only the explicitly named test database and never accepts a missing URI', () => {
  assert.equal(assertTestDatabaseUri('mongodb://127.0.0.1:27017/votepulse_test').pathname, '/votepulse_test');
  assert.throws(() => assertTestDatabaseUri(undefined), /MONGODB_TEST_URI is required/);
  assert.throws(() => assertTestDatabaseUri('mongodb://127.0.0.1:27017/votepulse'), /exactly votepulse_test/);
  assert.throws(() => assertTestDatabaseUri('mongodb://127.0.0.1:27017/votepulse_test_shadow'), /exactly votepulse_test/);
});

test('public user serializer never includes password hashes', () => {
  const user = { id: 'user-id', name: 'Test Voter', email: 'voter@example.test', role: 'voter', isActive: true, passwordHash: 'private-hash' };
  assert.deepEqual(toPublicUser(user), {
    id: 'user-id', name: 'Test Voter', email: 'voter@example.test', role: 'voter', isActive: true,
  });
});

test('JWT carries user ID and role, validates issuer/audience, and rejects expired tokens', () => {
  const user = { id: '507f1f77bcf86cd799439011', role: 'voter' };
  const token = signAuthToken(user, config);
  const payload = verifyAuthToken(token, config);
  assert.equal(payload.sub, user.id);
  assert.equal(payload.role, user.role);
  assert.throws(() => verifyAuthToken(token, { ...config, jwtSecret: 'different-secret-that-is-long-enough-123456789' }));
  const wrongIssuer = jwt.sign({ role: 'voter' }, config.jwtSecret, {
    subject: user.id, issuer: 'untrusted-issuer', audience: 'votepulse-client', expiresIn: '1h', algorithm: 'HS256',
  });
  assert.throws(() => verifyAuthToken(wrongIssuer, config), /issuer/i);
  const wrongAudience = jwt.sign({ role: 'voter' }, config.jwtSecret, {
    subject: user.id, issuer: 'votepulse-api', audience: 'untrusted-client', expiresIn: '1h', algorithm: 'HS256',
  });
  assert.throws(() => verifyAuthToken(wrongAudience, config), /audience/i);

  const expired = jwt.sign({ role: 'voter' }, config.jwtSecret, {
    subject: user.id, issuer: 'votepulse-api', audience: 'votepulse-client', expiresIn: '-1s', algorithm: 'HS256',
  });
  assert.throws(() => verifyAuthToken(expired, config), /expired/i);
});

test('production cookie configuration requires secure transport', () => {
  const production = loadConfig({ NODE_ENV: 'production', JWT_SECRET: 'production-test-secret-at-least-32-characters' });
  assert.equal(production.cookieSecure, true);
  assert.equal(production.cookieSameSite, 'none');
  assert.throws(() => loadConfig({ NODE_ENV: 'production', COOKIE_SECURE: 'false', JWT_SECRET: 'production-test-secret-at-least-32-characters' }), /COOKIE_SECURE must be true/);
});

test('HTTP-only cookie matches token expiry and clearing preserves cookie scope', () => {
  const cookieConfig = { ...config, jwtExpiresIn: '15m', jwtCookieMaxAgeMs: 900000, cookieSecure: false, cookieSameSite: 'lax' };
  const options = createAuthCookieOptions(cookieConfig);
  assert.equal(AUTH_COOKIE_NAME, 'votepulse_token');
  assert.equal(options.httpOnly, true);
  assert.equal(options.maxAge, 900000);
  assert.equal(options.path, '/api');
  assert.equal(options.sameSite, 'lax');
  assert.equal(options.secure, false);
  assert.deepEqual(createClearCookieOptions(cookieConfig), {
    httpOnly: true, secure: false, sameSite: 'lax', path: '/api',
  });
});

test('bcrypt hashes passwords and can compare them without storing plaintext', async () => {
  assert.equal(bcrypt.getRounds(DUMMY_PASSWORD_HASH), 12);
  assert.equal(await bcrypt.compare('not-a-real-user-password', DUMMY_PASSWORD_HASH), true);
  const password = 'test-password-value-123';
  const hash = await bcrypt.hash(password, 4);
  assert.notEqual(hash, password);
  assert.equal(await bcrypt.compare(password, hash), true);
  assert.equal(await bcrypt.compare('wrong-password-value', hash), false);
});

test('role middleware allows only the matching role', () => {
  const invoke = (middleware, user) => {
    const result = { status: null, body: null, passed: false };
    const response = {
      status(code) { result.status = code; return this; },
      json(body) { result.body = body; return this; },
    };
    middleware({ user }, response, () => { result.passed = true; });
    return result;
  };
  assert.equal(invoke(requireAdmin, { role: 'admin' }).passed, true);
  assert.equal(invoke(requireAdmin, { role: 'voter' }).status, 403);
  assert.equal(invoke(requireVoter, { role: 'voter' }).passed, true);
  assert.equal(invoke(requireVoter, undefined).status, 401);
});

test('HTTP registration rejects any caller-supplied role before database access and CORS is origin-restricted', async (context) => {
  const app = createApp({ ...config, corsOrigin: 'http://localhost:5173' });
  const server = app.listen(0, '127.0.0.1');
  context.after(() => new Promise((resolve) => server.close(resolve)));
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;

  const response = await fetch(`${base}/api/auth/register`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: 'http://localhost:5173' },
    body: JSON.stringify({ name: 'Test Voter', email: 'voter@example.test', password: 'long-password-123', confirmPassword: 'long-password-123', role: 'admin' }),
  });
  assert.equal(response.status, 400);
  assert.equal(response.headers.get('access-control-allow-origin'), 'http://localhost:5173');
  const body = await response.json();
  assert.equal(body.success, false);
  assert.equal(body.error.fields.role, 'Role cannot be set during public registration.');

  const disallowed = await fetch(`${base}/api/health`, { headers: { origin: 'https://untrusted.example' } });
  // cors emits the configured allow-origin value; it must never reflect the caller's origin.
  assert.equal(disallowed.headers.get('access-control-allow-origin'), 'http://localhost:5173');
  assert.notEqual(disallowed.headers.get('access-control-allow-origin'), 'https://untrusted.example');
});

