import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../models/user.model.js';
import authRoutes from '../routes/auth.routes.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireAdmin, requireVoter } from '../middleware/roleMiddleware.js';
import { hashPassword } from '../utils/password.js';
import { AUTH_COOKIE_NAME } from '../utils/auth.js';
import { assertTestDatabaseUri } from './integration-safety.js';

const testUri = process.env.MONGODB_TEST_URI;
const testSecret = 'integration-test-secret-long-enough-for-jwt';
const integrationConfig = {
  corsOrigin: 'http://localhost:5173',
  jwtSecret: testSecret,
  jwtExpiresIn: '15m',
  jwtCookieMaxAgeMs: 15 * 60 * 1000,
  cookieSameSite: 'lax',
  cookieSecure: false,
};

test('MongoDB-backed authentication integration', { skip: testUri ? false : 'Set MONGODB_TEST_URI in server/.env.test for the dedicated votepulse_test database.' }, async (context) => {
  // This guard runs before connecting and before any test cleanup can execute.
  assertTestDatabaseUri(testUri);
  await mongoose.connect(testUri, { serverSelectionTimeoutMS: 5000 });

  const createdUserIds = new Set();
  const addCreatedUser = (user) => {
    createdUserIds.add(user._id.toString());
    return user;
  };

  const app = express();
    app.use(express.json({ limit: '100kb' }));
    app.use('/api/auth', authRoutes(integrationConfig));
    app.get('/api/test/admin', requireAuth(integrationConfig), requireAdmin, (_request, response) => response.json({ success: true }));
    app.get('/api/test/voter', requireAuth(integrationConfig), requireVoter, (_request, response) => response.json({ success: true }));
    const server = app.listen(0, '127.0.0.1');
    await new Promise((resolve) => server.once('listening', resolve));
    context.after(async () => {
      await new Promise((resolve) => server.close(resolve));
      // Recheck immediately before destructive cleanup. Delete only IDs created and recorded by this run.
      assertTestDatabaseUri(testUri);
      if (createdUserIds.size) {
        await User.deleteMany({ _id: { $in: [...createdUserIds] } });
      }
      await mongoose.disconnect();
    });

    const baseUrl = `http://127.0.0.1:${server.address().port}`;
    const unique = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const emailFor = (label) => `${label}-${unique}@example.test`;
    const send = async (path, { method = 'GET', body, cookie, headers = {} } = {}) => {
      const requestHeaders = { ...headers };
      if (body !== undefined) requestHeaders['content-type'] = 'application/json';
      if (cookie) requestHeaders.cookie = cookie;
      const response = await fetch(`${baseUrl}${path}`, {
        method,
        headers: requestHeaders,
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
      const responseBody = await response.json();
      return { response, body: responseBody, setCookie: response.headers.get('set-cookie') };
    };
    const cookieValue = (setCookie) => setCookie?.split(';', 1)[0];
    const registerBody = (email, password = 'integration-password-123') => ({
      name: 'Integration Voter', email, password, confirmPassword: password,
    });

  await context.test('successful registration stores a bcrypt hash and returns a voter without password fields', async () => {
      const email = emailFor('register');
      const { response, body, setCookie } = await send('/api/auth/register', {
        method: 'POST', body: registerBody(`  ${email.toUpperCase()}  `),
      });
      const stored = await User.findOne({ email }).select('+passwordHash');
      if (stored) addCreatedUser(stored);
      assert.equal(response.status, 201);
      assert.equal(body.success, true);
      assert.equal(body.data.user.email, email);
      assert.equal(body.data.user.role, 'voter');
      assert.equal('password' in body.data.user, false);
      assert.equal('passwordHash' in body.data.user, false);
      assert.match(setCookie ?? '', new RegExp(`^${AUTH_COOKIE_NAME}=`));
      assert.match(setCookie ?? '', /HttpOnly/i);

      assert.ok(stored);
      assert.notEqual(stored.passwordHash, 'integration-password-123');
      assert.equal(await (await import('bcryptjs')).default.compare('integration-password-123', stored.passwordHash), true);
    });

    await context.test('duplicate email registration is rejected without creating another record', async () => {
      const email = emailFor('duplicate');
      const existing = addCreatedUser(await User.create({
        name: 'Existing Voter', email, passwordHash: await hashPassword('integration-password-456'), role: 'voter',
      }));
      const before = await User.countDocuments({ email });
      const { response, body } = await send('/api/auth/register', {
        method: 'POST', body: registerBody(email.toUpperCase()),
      });
      assert.equal(response.status, 409);
      assert.equal(body.success, false);
      assert.equal(await User.countDocuments({ email }), before);
      assert.equal(createdUserIds.has(existing._id.toString()), true);
    });

    await context.test('successful login authenticates with persisted credentials and rejects incorrect passwords', async () => {
      const email = emailFor('login');
      const user = addCreatedUser(await User.create({
        name: 'Login Voter', email, passwordHash: await hashPassword('correct-password-789'), role: 'voter',
      }));
      const success = await send('/api/auth/login', { method: 'POST', body: { email: email.toUpperCase(), password: 'correct-password-789' } });
      assert.equal(success.response.status, 200);
      assert.equal(success.body.data.user.id, user.id);
      assert.match(success.setCookie ?? '', new RegExp(`^${AUTH_COOKIE_NAME}=`));
      assert.equal('passwordHash' in success.body.data.user, false);

      const failure = await send('/api/auth/login', { method: 'POST', body: { email, password: 'incorrect-password-000' } });
      assert.equal(failure.response.status, 401);
      assert.equal(failure.body.error, 'Invalid email or password.');
    });

    await context.test('authenticated /me returns the persisted user and rejects absent, invalid, and expired JWTs', async () => {
      const email = emailFor('me');
      const { response: registration, setCookie } = await send('/api/auth/register', { method: 'POST', body: registerBody(email) });
      const user = await User.findOne({ email });
      if (user) addCreatedUser(user);
      assert.equal(registration.status, 201);
      assert.ok(user);
      const me = await send('/api/auth/me', { cookie: cookieValue(setCookie) });
      assert.equal(me.response.status, 200);
      assert.equal(me.body.data.user.id, user.id);

      const absent = await send('/api/auth/me');
      assert.equal(absent.response.status, 401);
      const invalid = await send('/api/auth/me', { cookie: `${AUTH_COOKIE_NAME}=not-a-jwt` });
      assert.equal(invalid.response.status, 401);
      const expiredToken = jwt.sign({ role: 'voter' }, testSecret, {
        subject: user.id, issuer: 'votepulse-api', audience: 'votepulse-client', expiresIn: '-1s', algorithm: 'HS256',
      });
      const expired = await send('/api/auth/me', { cookie: `${AUTH_COOKIE_NAME}=${expiredToken}` });
      assert.equal(expired.response.status, 401);
    });

    await context.test('logout clears the auth cookie and protected role routes enforce admin/voter roles', async () => {
      const voterEmail = emailFor('role-voter');
      const voterRegistration = await send('/api/auth/register', { method: 'POST', body: registerBody(voterEmail) });
      const voter = await User.findOne({ email: voterEmail });
      if (voter) addCreatedUser(voter);
      assert.ok(voter);
      const voterCookie = cookieValue(voterRegistration.setCookie);
      const voterAdminResult = await send('/api/test/admin', { cookie: voterCookie });
      assert.equal(voterAdminResult.response.status, 403);
      const voterRouteResult = await send('/api/test/voter', { cookie: voterCookie });
      assert.equal(voterRouteResult.response.status, 200);

      const admin = addCreatedUser(await User.create({
        name: 'Integration Admin', email: emailFor('role-admin'),
        passwordHash: await hashPassword('admin-test-password-123'), role: 'admin',
      }));
      const adminToken = jwt.sign({ role: 'admin' }, testSecret, {
        subject: admin.id, issuer: 'votepulse-api', audience: 'votepulse-client', expiresIn: '15m', algorithm: 'HS256',
      });
      assert.equal((await send('/api/test/admin', { cookie: `${AUTH_COOKIE_NAME}=${adminToken}` })).response.status, 200);
      assert.equal((await send('/api/test/voter', { cookie: `${AUTH_COOKIE_NAME}=${adminToken}` })).response.status, 403);

      const logout = await send('/api/auth/logout', { method: 'POST', cookie: voterCookie });
      assert.equal(logout.response.status, 200);
      assert.match(logout.setCookie ?? '', new RegExp(`^${AUTH_COOKIE_NAME}=`));
      assert.match(logout.setCookie ?? '', /Expires=Thu, 01 Jan 1970/i);
      assert.match(logout.setCookie ?? '', /Path=\/api/i);
    });
});
