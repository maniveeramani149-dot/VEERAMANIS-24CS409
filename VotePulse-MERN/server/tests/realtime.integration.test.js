import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import mongoose from 'mongoose';
import { io as createSocket } from 'socket.io-client';
import { createApp } from '../app.js';
import User from '../models/user.model.js';
import Poll from '../models/poll.model.js';
import { attachSocketServer, SOCKET_PATH } from '../realtime/socketServer.js';
import { signAuthToken } from '../utils/auth.js';
import { hashPassword } from '../utils/password.js';
import { assertTestDatabaseUri } from './integration-safety.js';

const testUri = process.env.MONGODB_TEST_URI;
const config = {
  port: 0,
  corsOrigin: 'http://127.0.0.1:5173',
  jwtSecret: 'realtime-integration-secret-long-enough',
  jwtExpiresIn: '15m',
  jwtCookieMaxAgeMs: 15 * 60 * 1000,
  cookieSameSite: 'lax',
  cookieSecure: false,
};

function nextEvent(socket, name) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(name, onEvent);
      reject(new Error(`Timed out waiting for ${name}.`));
    }, 3000);
    const onEvent = (payload) => {
      clearTimeout(timer);
      resolve(payload);
    };
    socket.once(name, onEvent);
  });
}

test('authenticated sockets receive one safe poll event after each successful admin mutation', {
  skip: testUri ? false : 'Set server/.env.test to the dedicated votepulse_test database.',
}, async (context) => {
  assertTestDatabaseUri(testUri);
  await mongoose.connect(testUri, { serverSelectionTimeoutMS: 5000 });
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const createdUsers = [];
  const createdPolls = [];
  const sockets = [];
  const app = createApp(config);
  const httpServer = createServer(app);
  const io = attachSocketServer(httpServer, config);
  app.set('io', io);
  httpServer.listen(0, '127.0.0.1');
  await new Promise((resolve) => httpServer.once('listening', resolve));

  context.after(async () => {
    for (const socket of sockets) socket.disconnect();
    await new Promise((resolve) => io.close(resolve));
    assertTestDatabaseUri(testUri);
    if (createdPolls.length) await Poll.deleteMany({ _id: { $in: createdPolls } });
    if (createdUsers.length) await User.deleteMany({ _id: { $in: createdUsers } });
    await mongoose.disconnect();
  });

  const base = `http://127.0.0.1:${httpServer.address().port}`;
  const makeUser = async (role) => {
    const user = await User.create({
      name: `Realtime ${role}`,
      email: `realtime-${role}-${suffix}@example.test`,
      passwordHash: await hashPassword('realtime-test-password-123'),
      role,
    });
    createdUsers.push(user._id);
    return user;
  };
  const admin = await makeUser('admin');
  const voter = await makeUser('voter');
  const adminCookie = `votepulse_token=${signAuthToken(admin, config)}`;
  const voterCookie = `votepulse_token=${signAuthToken(voter, config)}`;
  const connect = (cookie) => {
    const socket = createSocket(base, {
      path: SOCKET_PATH,
      transports: ['websocket'],
      extraHeaders: cookie ? { cookie } : {},
      reconnection: false,
      timeout: 3000,
    });
    sockets.push(socket);
    return socket;
  };

  const adminSocket = connect(adminCookie);
  const voterSocket = connect(voterCookie);
  await Promise.all([nextEvent(adminSocket, 'connect'), nextEvent(voterSocket, 'connect')]);
  const received = { admin: {}, voter: {} };
  for (const [label, socket] of [['admin', adminSocket], ['voter', voterSocket]]) {
    for (const eventName of ['poll:created', 'poll:updated', 'poll:deleted']) {
      received[label][eventName] = [];
      socket.on(eventName, (payload) => received[label][eventName].push(payload));
    }
  }
  const unauthenticated = connect();
  const rejected = nextEvent(unauthenticated, 'connect_error');
  const rejection = await rejected;
  assert.match(rejection.message, /Authentication required/);
  unauthenticated.disconnect();

  const pollPayload = {
    title: 'Realtime integration poll',
    description: 'Created in the dedicated integration database.',
    category: 'Integration',
    startsAt: '2030-01-01T10:00:00.000Z',
    endsAt: '2030-01-02T10:00:00.000Z',
  };
  const send = (method, path, cookie, body) => fetch(`${base}${path}`, {
    method,
    headers: { cookie, ...(body ? { 'content-type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const voterMutation = await send('POST', '/api/polls', voterCookie, pollPayload);
  assert.equal(voterMutation.status, 403);

  const createdForAdmin = nextEvent(adminSocket, 'poll:created');
  const createdForVoter = nextEvent(voterSocket, 'poll:created');
  const createResponse = await send('POST', '/api/polls', adminCookie, pollPayload);
  assert.equal(createResponse.status, 201);
  const poll = (await createResponse.json()).data.poll;
  createdPolls.push(poll._id);
  const [adminCreated, voterCreated] = await Promise.all([createdForAdmin, createdForVoter]);
  assert.equal(adminCreated.poll._id, poll._id);
  assert.equal(voterCreated.poll._id, poll._id);
  assert.equal(Object.hasOwn(adminCreated.poll, 'createdBy'), false);

  const updatedForAdmin = nextEvent(adminSocket, 'poll:updated');
  const updatedForVoter = nextEvent(voterSocket, 'poll:updated');
  const updatedResponse = await send('PATCH', `/api/polls/${poll._id}`, adminCookie, { title: 'Realtime poll updated' });
  assert.equal(updatedResponse.status, 200);
  const [adminUpdated, voterUpdated] = await Promise.all([updatedForAdmin, updatedForVoter]);
  assert.equal(adminUpdated.poll.title, 'Realtime poll updated');
  assert.equal(voterUpdated.poll._id, poll._id);

  const deletedForAdmin = nextEvent(adminSocket, 'poll:deleted');
  const deletedForVoter = nextEvent(voterSocket, 'poll:deleted');
  const deleteResponse = await send('DELETE', `/api/polls/${poll._id}`, adminCookie);
  assert.equal(deleteResponse.status, 200);
  const [adminDeleted, voterDeleted] = await Promise.all([deletedForAdmin, deletedForVoter]);
  assert.deepEqual(adminDeleted, { pollId: poll._id });
  assert.deepEqual(voterDeleted, { pollId: poll._id });
  await new Promise((resolve) => setTimeout(resolve, 30));
  for (const label of ['admin', 'voter']) {
    for (const eventName of ['poll:created', 'poll:updated', 'poll:deleted']) {
      assert.equal(received[label][eventName].length, 1, `${label} should receive exactly one ${eventName} event`);
    }
  }
  createdPolls.splice(createdPolls.indexOf(poll._id), 1);

  adminSocket.disconnect();
  assert.equal(adminSocket.connected, false);
  assert.equal(await Poll.exists({ _id: poll._id }), null);
});
